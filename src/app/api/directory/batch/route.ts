import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { User } from "@/models/User";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    if (!user.batch) {
      return NextResponse.json({ batch: "", members: [] });
    }

    const members = await User.find({
      batch: user.batch,
      isActive: true,
      role: { $ne: "ADMIN" },
    })
      .select("ytkId name city dateOfBirth photo role batch gosthiGroup")
      .populate("gosthiGroup", "name code")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({ batch: user.batch, members });
  } catch (err) {
    return handleApiError(err, "Failed to load batch list.");
  }
}
