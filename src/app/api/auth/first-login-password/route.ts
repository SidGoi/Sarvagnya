import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import {
  attachSessionCookie,
  getOnboardingPayload,
  hashPassword,
  signToken,
} from "@/lib/auth";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const firstLoginPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters long.")
      .max(100, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirm password do not match.",
    path: ["confirmPassword"],
  });

export async function POST(request: Request) {
  try {
    const onboarding = await getOnboardingPayload();
    if (!onboarding) {
      return NextResponse.json(
        { error: "First-time login session expired. Please sign in with your YTK ID again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { newPassword } = firstLoginPasswordSchema.parse(body);

    await connectDB();
    const user = await User.findById(onboarding.sub)
      .populate("gosthiGroup", "name code city zone")
      .exec();

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Account not found or inactive." }, { status: 404 });
    }

    user.passwordHash = await hashPassword(newPassword);
    user.mustChangePassword = false;
    await user.save();

    const sessionToken = await signToken({
      sub: user._id.toString(),
      ytkId: user.ytkId,
      role: user.role,
      purpose: "session",
    });

    const response = NextResponse.json({
      ok: true,
      redirectTo: "/dashboard",
      user: sanitizeUser(user.toObject()),
    });
    attachSessionCookie(response, sessionToken);
    return response;
  } catch (err) {
    return handleApiError(err, "Unable to set password.");
  }
}
