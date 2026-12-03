import { NextResponse } from "next/server";
import { runSeedData } from "@/lib/seed";
import { handleApiError } from "@/lib/api-utils";
import { User } from "@/models/User";
import { connectDB } from "@/lib/db";

export async function POST() {
  try {
    await connectDB();
    const userCount = await User.countDocuments();
    if (process.env.NODE_ENV === "production" && userCount > 0) {
      return NextResponse.json(
        { error: "Seeding is disabled in production once users exist." },
        { status: 403 }
      );
    }
    const result = await runSeedData();
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err, "Failed to seed database.");
  }
}
