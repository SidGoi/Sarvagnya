import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { User } from "@/models/User";
import { GosthiGroup } from "@/models/GosthiGroup";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    if (!groupId) {
      return NextResponse.json({ group: null, members: [] });
    }

    const [group, members] = await Promise.all([
      GosthiGroup.findById(groupId).lean(),
      User.find({
        gosthiGroup: groupId,
        isActive: true,
        role: { $ne: "ADMIN" },
      })
        .select("ytkId name city dateOfBirth photo role batch mobile")
        .sort({ role: 1, name: 1 })
        .lean(),
    ]);

    return NextResponse.json({ group, members });
  } catch (err) {
    return handleApiError(err, "Failed to load Gosthi mates.");
  }
}
