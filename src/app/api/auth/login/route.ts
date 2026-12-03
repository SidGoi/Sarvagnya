import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import {
  attachOnboardingCookie,
  attachSessionCookie,
  signToken,
  verifyPassword,
} from "@/lib/auth";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const loginSchema = z.object({
  ytkId: z.string().trim().min(2, "Please enter your YTK ID."),
  password: z.string().min(1, "Please enter your password."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { ytkId, password } = loginSchema.parse(body);

    await connectDB();
    const user = await User.findOne({ ytkId: ytkId.toUpperCase() })
      .populate("gosthiGroup", "name code city zone")
      .exec();

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Invalid YTK ID or account is inactive." },
        { status: 401 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid YTK ID or password." },
        { status: 401 }
      );
    }

    if (user.mustChangePassword) {
      const onboardingToken = await signToken(
        {
          sub: user._id.toString(),
          ytkId: user.ytkId,
          role: user.role,
          purpose: "first_login",
        },
        "15m"
      );
      const response = NextResponse.json({
        requiresPasswordSetup: true,
        ytkId: user.ytkId,
        name: user.name,
        message: "First-time login detected. Please generate your new password.",
      });
      attachOnboardingCookie(response, onboardingToken);
      return response;
    }

    const sessionToken = await signToken({
      sub: user._id.toString(),
      ytkId: user.ytkId,
      role: user.role,
      purpose: "session",
    });

    const response = NextResponse.json({
      requiresPasswordSetup: false,
      redirectTo: "/dashboard",
      user: sanitizeUser(user.toObject()),
    });
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    return handleApiError(err, "Sign in failed.");
  }
}
