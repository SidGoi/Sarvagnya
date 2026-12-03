import { sendNotification, setVapidDetails } from "web-push";
import type { Types } from "mongoose";
import { Notification } from "@/models/Notification";
import { PushSubscription } from "@/models/PushSubscription";

export function isWebPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      process.env.VAPID_SUBJECT?.trim()
  );
}

export async function dispatchNotifications(params: {
  recipientIds: Array<Types.ObjectId | string>;
  title: string;
  body: string;
  type: "ANNOUNCEMENT" | "POLL" | "PHOTO_STATUS" | "GOSTHI";
  link?: string;
}): Promise<void> {
  const uniqueIds = Array.from(
    new Set(params.recipientIds.map((id) => id.toString()).filter(Boolean))
  );

  if (uniqueIds.length === 0) return;

  await Notification.insertMany(
    uniqueIds.map((recipient) => ({
      recipient,
      title: params.title,
      body: params.body,
      type: params.type,
      link: params.link ?? "/dashboard/announcements",
      isRead: false,
    }))
  );

  if (!isWebPushConfigured()) return;

  setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const subs = await PushSubscription.find({ user: { $in: uniqueIds } }).lean();
  if (subs.length === 0) return;

  const payload = JSON.stringify({
    title: params.title,
    body: params.body,
    link: params.link ?? "/dashboard/announcements",
    type: params.type,
  });

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          payload
        );
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? (err as { statusCode?: number }).statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        }
      }
    })
  );
}
