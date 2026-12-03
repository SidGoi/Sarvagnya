import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { attachSessionCookie, hashPassword, signToken } from "@/lib/auth";
import { isValidIndianMobile, normalizeIndianMobile } from "@/lib/constants";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const forgotPasswordSchema = z
  .object({
    mobile: z.string().trim().min(10, "Please enter your registered mobile number."),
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
    const body = await request.json();
    const { mobile, newPassword } = forgotPasswordSchema.parse(body);

    if (!isValidIndianMobile(mobile)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number (+91)." },
        { status: 400 }
      );
    }

    const normalizedMobile = normalizeIndianMobile(mobile);
    await connectDB();

    const user = await User.findOne({ mobile: normalizedMobile, isActive: true })
      .populate("gosthiGroup", "name code city zone")
      .exec();

    if (!user) {
      return NextResponse.json(
        { error: "No active account is registered with this mobile number." },
        { status: 404 }
      );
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
    return handleApiError(err, "Unable to reset password.");
  }
}
