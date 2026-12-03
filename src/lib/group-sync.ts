import type { Types } from "mongoose";
import { GosthiGroup } from "@/models/GosthiGroup";
import { User } from "@/models/User";

interface SyncGroupInput {
  groupId: Types.ObjectId | string;
  sanchalakId?: string | null;
  sahSanchalakIds: string[];
  sevakIds?: string[];
}

/**
 * Synchronizes GosthiGroup leadership/members and keeps User.gosthiGroup consistent.
 * Enforces: max 1 Sanchalak, minimum 1 Sah Sanchalak per active group.
 */
export async function syncGroupMemberships({
  groupId,
  sanchalakId,
  sahSanchalakIds,
  sevakIds,
}: SyncGroupInput): Promise<void> {
  const uniqueSahIds = Array.from(new Set(sahSanchalakIds.filter(Boolean)));
  const uniqueSevakIds = sevakIds ? Array.from(new Set(sevakIds.filter(Boolean))) : null;

  if (uniqueSahIds.length < 1) {
    throw new Error("Each Gosthi Group must have at least 1 Sah Sanchalak.");
  }

  if (sanchalakId && uniqueSahIds.includes(sanchalakId)) {
    throw new Error("A user cannot be both Sanchalak and Sah Sanchalak in the same group.");
  }

  const group = await GosthiGroup.findById(groupId);
  if (!group) {
    throw new Error("Gosthi Group not found.");
  }

  // Clear previous leadership assignments from users removed from this group
  const assignedIds = new Set<string>([
    ...(sanchalakId ? [sanchalakId] : []),
    ...uniqueSahIds,
    ...(uniqueSevakIds ?? []),
  ]);

  if (uniqueSevakIds !== null) {
    await User.updateMany(
      { gosthiGroup: group._id, _id: { $nin: Array.from(assignedIds) } },
      { $set: { gosthiGroup: null } }
    );
  } else {
    // Only clear prior leaders who are no longer leaders in this group
    const priorLeaders = [
      ...(group.sanchalak ? [group.sanchalak.toString()] : []),
      ...group.sahSanchalaks.map((id) => id.toString()),
    ].filter((id) => !assignedIds.has(id));
    if (priorLeaders.length > 0) {
      await User.updateMany(
        { _id: { $in: priorLeaders }, gosthiGroup: group._id },
        { $set: { gosthiGroup: null } }
      );
    }
  }

  if (sanchalakId) {
    // Ensure this Sanchalak isn't leading another group
    await GosthiGroup.updateMany(
      { _id: { $ne: group._id }, sanchalak: sanchalakId },
      { $set: { sanchalak: null } }
    );
    await User.findByIdAndUpdate(sanchalakId, {
      $set: { role: "SANCHALAK", gosthiGroup: group._id },
    });
  }

  if (uniqueSahIds.length > 0) {
    await GosthiGroup.updateMany(
      { _id: { $ne: group._id } },
      { $pull: { sahSanchalaks: { $in: uniqueSahIds } } }
    );
    await User.updateMany(
      { _id: { $in: uniqueSahIds } },
      { $set: { role: "SAH_SANCHALAK", gosthiGroup: group._id } }
    );
  }

  if (uniqueSevakIds && uniqueSevakIds.length > 0) {
    await User.updateMany(
      { _id: { $in: uniqueSevakIds }, role: { $ne: "ADMIN" } },
      { $set: { role: "SEVAK", gosthiGroup: group._id } }
    );
  }

  await GosthiGroup.findByIdAndUpdate(group._id, {
    $set: {
      sanchalak: sanchalakId || null,
      sahSanchalaks: uniqueSahIds,
    },
  });
}
