import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { GosthiGroup } from "@/models/GosthiGroup";
import { User } from "@/models/User";
import { syncGroupMemberships } from "@/lib/group-sync";
import { handleApiError } from "@/lib/api-utils";

const updateGroupSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  zone: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
  sanchalakId: z.string().nullable().optional(),
  sahSanchalakIds: z
    .array(z.string())
    .min(1, "Each Gosthi Group requires at least 1 Sah Sanchalak."),
  sevakIds: z.array(z.string()).optional(),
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
    const parsed = updateGroupSchema.parse(body);

    const existing = await GosthiGroup.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Gosthi Group not found." }, { status: 404 });
    }

    if (parsed.name !== undefined) existing.name = parsed.name;
    if (parsed.city !== undefined) existing.city = parsed.city;
    if (parsed.zone !== undefined) existing.zone = parsed.zone;
    if (parsed.description !== undefined) existing.description = parsed.description;
    if (parsed.isActive !== undefined) existing.isActive = parsed.isActive;
    await existing.save();

    await syncGroupMemberships({
      groupId: existing._id,
      sanchalakId: parsed.sanchalakId ?? null,
      sahSanchalakIds: parsed.sahSanchalakIds,
      sevakIds: parsed.sevakIds,
    });

    const populated = await GosthiGroup.findById(existing._id)
      .populate("sanchalak", "name ytkId role city photo")
      .populate("sahSanchalaks", "name ytkId role city photo")
      .lean();

    return NextResponse.json({ group: populated });
  } catch (err) {
    return handleApiError(err, "Failed to update Gosthi Group.");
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
    const deleted = await GosthiGroup.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Gosthi Group not found." }, { status: 404 });
    }
    await User.updateMany({ gosthiGroup: id }, { $set: { gosthiGroup: null } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to delete Gosthi Group.");
  }
}
