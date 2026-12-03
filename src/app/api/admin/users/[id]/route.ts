import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireApiUser } from "@/lib/auth";
import { isValidIndianMobile, normalizeIndianMobile, USER_ROLES } from "@/lib/constants";
import { User } from "@/models/User";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  mobile: z.string().trim().min(10).optional(),
  email: z.string().trim().optional(),
  role: z.enum(USER_ROLES).optional(),
  batch: z.string().trim().max(80).optional(),
  city: z.string().trim().max(100).optional(),
  gosthiGroup: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  resetPassword: z.string().min(6).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (parsed.name !== undefined) updateData.name = parsed.name;
    if (parsed.email !== undefined) updateData.email = parsed.email;
    if (parsed.role !== undefined) updateData.role = parsed.role;
    if (parsed.batch !== undefined) updateData.batch = parsed.batch;
    if (parsed.city !== undefined) updateData.city = parsed.city;
    if (parsed.gosthiGroup !== undefined) updateData.gosthiGroup = parsed.gosthiGroup || null;
    if (parsed.isActive !== undefined) updateData.isActive = parsed.isActive;

    if (parsed.mobile !== undefined) {
      if (!isValidIndianMobile(parsed.mobile)) {
        return NextResponse.json(
          { error: "Please enter a valid 10-digit Indian mobile number (+91)." },
          { status: 400 }
        );
      }
      updateData.mobile = normalizeIndianMobile(parsed.mobile);
    }

    if (parsed.resetPassword) {
      updateData.passwordHash = await hashPassword(parsed.resetPassword);
      updateData.mustChangePassword = true;
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
      .select("-passwordHash")
      .populate("gosthiGroup", "name code city")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({ user: sanitizeUser(updated) });
  } catch (err) {
    return handleApiError(err, "Failed to update user.");
  }
}
