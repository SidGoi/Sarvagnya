import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { Notification } from "@/models/Notification";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: user._id })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      Notification.countDocuments({ recipient: user._id, isRead: false }),
    ]);

    return NextResponse.json({ notifications, unreadCount });
  } catch (err) {
    return handleApiError(err, "Failed to load notifications.");
  }
}

const markReadSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { id, markAll } = markReadSchema.parse(body);

    if (markAll) {
      await Notification.updateMany(
        { recipient: user._id, isRead: false },
        { $set: { isRead: true } }
      );
    } else if (id) {
      await Notification.updateOne(
        { _id: id, recipient: user._id },
        { $set: { isRead: true } }
      );
    }

    const unreadCount = await Notification.countDocuments({
      recipient: user._id,
      isRead: false,
    });
    return NextResponse.json({ ok: true, unreadCount });
  } catch (err) {
    return handleApiError(err, "Failed to update notification.");
  }
}
