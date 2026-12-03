import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireApiUser } from "@/lib/auth";
import { isValidIndianMobile, normalizeIndianMobile, USER_ROLES } from "@/lib/constants";
import { User } from "@/models/User";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const createUserSchema = z.object({
  ytkId: z.string().trim().min(2, "YTK ID is required.").max(40),
  name: z.string().trim().min(2, "Name is required.").max(120),
  mobile: z.string().trim().min(10, "Mobile number is required."),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email.")
    .default(""),
  role: z.enum(USER_ROLES).default("SEVAK"),
  batch: z.string().trim().max(80).default(""),
  city: z.string().trim().max(100).default(""),
  dateOfBirth: z.string().nullable().optional(),
  gosthiGroup: z.string().nullable().optional(),
  defaultPassword: z.string().min(6, "Default password must be at least 6 characters.").default("Password@123"),
  mustChangePassword: z.boolean().default(true),
});

export async function GET() {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const users = await User.find()
      .select("-passwordHash")
      .populate("gosthiGroup", "name code city")
      .sort({ role: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err, "Failed to load users.");
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createUserSchema.parse(body);

    if (!isValidIndianMobile(parsed.mobile)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number (+91)." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.defaultPassword);
    const created = await User.create({
      ytkId: parsed.ytkId.toUpperCase(),
      name: parsed.name,
      mobile: normalizeIndianMobile(parsed.mobile),
      email: parsed.email,
      role: parsed.role,
      batch: parsed.batch,
      city: parsed.city,
      dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
      gosthiGroup: parsed.gosthiGroup || null,
      passwordHash,
      mustChangePassword: parsed.mustChangePassword,
    });

    const populated = await User.findById(created._id)
      .select("-passwordHash")
      .populate("gosthiGroup", "name code city")
      .lean();

    return NextResponse.json(
      { user: populated ? sanitizeUser(populated) : null },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err, "Failed to create user.");
  }
}
