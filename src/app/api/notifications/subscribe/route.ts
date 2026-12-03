import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { PushSubscription } from "@/models/PushSubscription";
import { isWebPushConfigured } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  return NextResponse.json({
    webPushEnabled: isWebPushConfigured(),
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "",
  });
}

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const sub = subscribeSchema.parse(body);

    await PushSubscription.findOneAndUpdate(
      { endpoint: sub.endpoint },
      {
        $set: {
          user: user._id,
          endpoint: sub.endpoint,
          keys: sub.keys,
          userAgent: request.headers.get("user-agent") || "",
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to save device push subscription.");
  }
}

export async function DELETE(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
    if (endpoint) {
      await PushSubscription.deleteOne({ user: user._id, endpoint });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "Failed to remove push subscription.");
  }
}
