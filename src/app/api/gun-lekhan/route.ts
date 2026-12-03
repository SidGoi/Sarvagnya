import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { GunLekhan } from "@/models/GunLekhan";
import { handleApiError } from "@/lib/api-utils";

const createGunSchema = z.object({
  subjectUser: z.string().optional().nullable(),
  subjectName: z.string().trim().min(2, "Please enter the person's name.").max(120),
  virtues: z.array(z.string().trim().min(1).max(60)).min(1, "Add at least one Gun (virtue)."),
  observationDate: z.string().min(1, "Observation date is required."),
  description: z.string().trim().min(10, "Please write at least 10 characters.").max(3000),
  visibility: z.enum(["GROUP", "ALL", "PRIVATE"]).default("GROUP"),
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
        { subjectUser: user._id },
        { visibility: "ALL" },
      ];
      if (groupId) {
        orClauses.push({ visibility: "GROUP", gosthiGroup: groupId });
      }
      query = { $or: orClauses };
    }

    const items = await GunLekhan.find(query)
      .populate("author", "name ytkId role photo")
      .populate("subjectUser", "name ytkId role photo")
      .sort({ observationDate: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "Failed to load Gun Lekhan entries.");
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createGunSchema.parse(body);

    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    const item = await GunLekhan.create({
      author: user._id,
      gosthiGroup: groupId || null,
      subjectUser: parsed.subjectUser || null,
      subjectName: parsed.subjectName,
      virtues: parsed.virtues,
      observationDate: new Date(parsed.observationDate),
      description: parsed.description,
      visibility: parsed.visibility,
    });

    const populated = await GunLekhan.findById(item._id)
      .populate("author", "name ytkId role photo")
      .populate("subjectUser", "name ytkId role photo")
      .lean();

    return NextResponse.json({ item: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to save Gun Lekhan.");
  }
}
