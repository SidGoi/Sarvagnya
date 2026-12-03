import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { MonthlyGosthi } from "@/models/MonthlyGosthi";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

const materialSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  title: z.string().trim().min(3, "Title is required.").max(200),
  theme: z.string().trim().max(300).default(""),
  description: z.string().trim().max(3000).default(""),
  dueWindowStart: z.string().nullable().optional(),
  dueWindowEnd: z.string().nullable().optional(),
  materialTable: z.object({
    columns: z.array(z.string().trim().min(1)).min(1),
    rows: z.array(z.object({ cells: z.array(z.string()) })).default([]),
  }),
  materialLinks: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Link title is required."),
        kind: z.enum(["PDF", "BOX", "LINK"]).default("PDF"),
        url: z.string().url("Please enter a valid download URL."),
        publicId: z.string().optional().default(""),
        fileSizeLabel: z.string().optional().default(""),
      })
    )
    .default([]),
  isPublished: z.boolean().default(true),
});

// STRICT ACCESS: Meeting Materials are ONLY accessed by Sanchalak (and Admin who manages them).
export async function GET() {
  const { user, errorResponse } = await requireApiUser(["SANCHALAK", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const query = user.role === "ADMIN" ? {} : { isPublished: true };
    const materials = await MonthlyGosthi.find(query)
      .populate("createdBy", "name ytkId")
      .sort({ year: -1, month: -1 })
      .lean();

    return NextResponse.json({ materials });
  } catch (err) {
    return handleApiError(err, "Failed to load monthly Gosthi materials.");
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = materialSchema.parse(body);

    const material = await MonthlyGosthi.create({
      month: parsed.month,
      year: parsed.year,
      title: parsed.title,
      theme: parsed.theme,
      description: parsed.description,
      dueWindowStart: parsed.dueWindowStart ? new Date(parsed.dueWindowStart) : null,
      dueWindowEnd: parsed.dueWindowEnd ? new Date(parsed.dueWindowEnd) : null,
      materialTable: parsed.materialTable,
      materialLinks: parsed.materialLinks,
      isPublished: parsed.isPublished,
      createdBy: user._id,
    });

    if (material.isPublished) {
      const sanchalaks = await User.find({ role: "SANCHALAK", isActive: true })
        .select("_id")
        .lean();
      await dispatchNotifications({
        recipientIds: sanchalaks.map((s) => s._id),
        title: `New Gosthi Material: ${material.title}`,
        body: "Admin has uploaded monthly Gosthi meeting material & download links for Sanchalaks.",
        type: "GOSTHI",
        link: "/dashboard/material",
      });
    }

    return NextResponse.json({ material }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create monthly Gosthi material.");
  }
}
