import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { MonthlyGosthi } from "@/models/MonthlyGosthi";
import { handleApiError } from "@/lib/api-utils";

const updateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  theme: z.string().trim().max(300).optional(),
  description: z.string().trim().max(3000).optional(),
  dueWindowStart: z.string().nullable().optional(),
  dueWindowEnd: z.string().nullable().optional(),
  materialTable: z
    .object({
      columns: z.array(z.string().trim().min(1)).min(1),
      rows: z.array(z.object({ cells: z.array(z.string()) })),
    })
    .optional(),
  materialLinks: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        kind: z.enum(["PDF", "BOX", "LINK"]),
        url: z.string().url(),
        publicId: z.string().optional().default(""),
        fileSizeLabel: z.string().optional().default(""),
      })
    )
    .optional(),
  isPublished: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateSchema.parse(body);

    const updated = await MonthlyGosthi.findByIdAndUpdate(
      id,
      {
        $set: {
          ...parsed,
          ...(parsed.dueWindowStart !== undefined
            ? { dueWindowStart: parsed.dueWindowStart ? new Date(parsed.dueWindowStart) : null }
            : {}),
          ...(parsed.dueWindowEnd !== undefined
            ? { dueWindowEnd: parsed.dueWindowEnd ? new Date(parsed.dueWindowEnd) : null }
            : {}),
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Monthly material not found." }, { status: 404 });
    }
    return NextResponse.json({ material: updated });
  } catch (err) {
    return handleApiError(err, "Failed to update material.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const deleted = await MonthlyGosthi.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Monthly material not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete material.");
  }
}
