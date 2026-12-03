import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isWebPushConfigured } from "@/lib/notifications";

export async function GET() {
  let dbConnected = false;
  let dbError: string | null = null;

  try {
    await connectDB();
    dbConnected = true;
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database connection failed";
  }

  return NextResponse.json({
    ok: dbConnected,
    database: { connected: dbConnected, error: dbError },
    cloudinaryConfigured: isCloudinaryConfigured(),
    webPushConfigured: isWebPushConfigured(),
  });
}
