import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { GosthiGroup } from "@/models/GosthiGroup";
import { User } from "@/models/User";
import { syncGroupMemberships } from "@/lib/group-sync";
import { handleApiError } from "@/lib/api-utils";

const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Group name is required.").max(120),
  code: z.string().trim().min(2, "Group code is required.").max(30),
  city: z.string().trim().min(2, "City is required.").max(100),
  zone: z.string().trim().max(100).default(""),
  description: z.string().trim().max(500).default(""),
  sanchalakId: z.string().nullable().optional(),
  sahSanchalakIds: z
    .array(z.string())
    .min(1, "Assign at least 1 Sah Sanchalak to each Gosthi Group."),
  sevakIds: z.array(z.string()).default([]),
});

export async function GET() {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const [groups, allMembers] = await Promise.all([
      GosthiGroup.find()
        .populate("sanchalak", "name ytkId role city photo")
        .populate("sahSanchalaks", "name ytkId role city photo")
        .sort({ name: 1 })
        .lean(),
      User.find({ role: { $ne: "ADMIN" }, isActive: true })
        .select("name ytkId role gosthiGroup city batch")
        .lean(),
    ]);

    const enriched = groups.map((group) => {
      const members = allMembers.filter(
        (m) => m.gosthiGroup?.toString() === group._id.toString()
      );
      return {
        ...group,
        sevaks: members.filter((m) => m.role === "SEVAK"),
        memberCount: members.length,
      };
    });

    return NextResponse.json({ groups: enriched });
  } catch (err) {
    return handleApiError(err, "Failed to load Gosthi Groups.");
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createGroupSchema.parse(body);

    const group = await GosthiGroup.create({
      name: parsed.name,
      code: parsed.code.toUpperCase(),
      city: parsed.city,
      zone: parsed.zone,
      description: parsed.description,
      sanchalak: parsed.sanchalakId || null,
      sahSanchalaks: parsed.sahSanchalakIds,
    });

    await syncGroupMemberships({
      groupId: group._id,
      sanchalakId: parsed.sanchalakId || null,
      sahSanchalakIds: parsed.sahSanchalakIds,
      sevakIds: parsed.sevakIds,
    });

    const populated = await GosthiGroup.findById(group._id)
      .populate("sanchalak", "name ytkId role city photo")
      .populate("sahSanchalaks", "name ytkId role city photo")
      .lean();

    return NextResponse.json({ group: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create Gosthi Group.");
  }
}
