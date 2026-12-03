import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { PrasangLekhan } from "@/models/PrasangLekhan";
import { handleApiError } from "@/lib/api-utils";

const createPrasangSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(180),
  incidentDate: z.string().min(1, "Date is required."),
  category: z.string().trim().max(60).default("Inspiration"),
  place: z.string().trim().max(120).default(""),
  content: z.string().trim().min(10, "Please share at least 10 characters.").max(5000),
  mediaUrl: z.string().trim().optional().default(""),
  mediaPublicId: z.string().trim().optional().default(""),
  visibility: z.enum(["GROUP", "BATCH", "ALL", "PRIVATE"]).default("GROUP"),
});

export async function GET(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "feed";

    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    let query: Record<string, unknown> = {};
    if (scope === "mine") {
      query = { author: user._id };
    } else if (user.role === "ADMIN") {
      query = {};
    } else {
      const orClauses: Record<string, unknown>[] = [
        { author: user._id },
        { visibility: "ALL" },
      ];
      if (groupId) {
        orClauses.push({ visibility: "GROUP", gosthiGroup: groupId });
      }
      if (user.batch) {
        orClauses.push({ visibility: "BATCH", batch: user.batch });
      }
      query = { $or: orClauses };
    }

    const items = await PrasangLekhan.find(query)
      .populate("author", "name ytkId role photo city batch")
      .populate("gosthiGroup", "name code")
      .sort({ incidentDate: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load Prasang Lekhan entries.");
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createPrasangSchema.parse(body);

    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    const item = await PrasangLekhan.create({
      author: user._id,
      gosthiGroup: groupId || null,
      batch: user.batch || "",
      title: parsed.title,
      incidentDate: new Date(parsed.incidentDate),
      category: parsed.category,
      place: parsed.place,
      content: parsed.content,
      mediaUrl: parsed.mediaUrl,
      mediaPublicId: parsed.mediaPublicId,
      visibility: parsed.visibility,
    });

    const populated = await PrasangLekhan.findById(item._id)
      .populate("author", "name ytkId role photo city batch")
      .populate("gosthiGroup", "name code")
      .lean();

    return NextResponse.json({ item: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to save Prasang Lekhan.");
  }
}
