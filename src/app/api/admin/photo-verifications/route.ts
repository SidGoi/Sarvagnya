import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const queue = await User.find({
      role: { $ne: "ADMIN" },
      "photo.url": { $ne: "" },
    })
      .select("ytkId name role batch city photo gosthiGroup")
      .populate("gosthiGroup", "name code")
      .sort({ "photo.status": 1, "photo.uploadedAt": -1 })
      .lean();

    return NextResponse.json({ queue });
  } catch (err) {
    return handleApiError(err, "Failed to load photo verification queue.");
  }
}

const verifyPhotoSchema = z.object({
  userId: z.string().min(1),
  decision: z.enum(["VERIFIED", "REJECTED"]),
  rejectionReason: z.string().trim().max(300).optional().default(""),
});

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = verifyPhotoSchema.parse(body);

    const target = await User.findById(parsed.userId);
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    target.photo.status = parsed.decision;
    target.photo.rejectionReason =
      parsed.decision === "REJECTED"
        ? parsed.rejectionReason || "Please upload a clear recent portrait photo."
        : "";
    target.photo.verifiedBy = user._id;
    target.photo.verifiedAt = new Date();
    await target.save();

    await dispatchNotifications({
      recipientIds: [target._id],
      title:
        parsed.decision === "VERIFIED"
          ? "Profile Photo Verified"
          : "Profile Photo Needs Re-Upload",
      body:
        parsed.decision === "VERIFIED"
          ? "Admin has verified your current profile photo."
          : `Your profile photo was rejected: ${target.photo.rejectionReason}`,
      type: "PHOTO_STATUS",
      link: "/dashboard/profile",
    });

    return NextResponse.json({
      ok: true,
      userId: target._id,
      photo: target.photo,
    });
  } catch (err) {
    return handleApiError(err, "Failed to update photo verification.");
  }
}
