import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { isValidIndianMobile, normalizeIndianMobile } from "@/lib/constants";
import { User } from "@/models/User";
import { handleApiError, sanitizeUser } from "@/lib/api-utils";

const familyMemberSchema = z.object({
  name: z.string().trim().max(120).default(""),
  mobile: z.string().trim().max(20).default(""),
  profession: z.string().trim().max(120).default(""),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address.")
    .default(""),
  mobile: z.string().trim().min(10, "Mobile number is required."),
  city: z.string().trim().max(100).default(""),
  dateOfBirth: z.string().nullable().optional(),
  currentAddress: z.string().trim().max(500).default(""),
  liveLocation: z
    .object({
      latitude: z.number().nullable().optional(),
      longitude: z.number().nullable().optional(),
      accuracy: z.number().nullable().optional(),
      capturedAt: z.string().nullable().optional(),
      mapUrl: z.string().optional(),
    })
    .optional(),
  family: z.object({
    maritalStatus: z.enum(["UNMARRIED", "MARRIED", "OTHER"]).default("UNMARRIED"),
    marriageDate: z.string().nullable().optional(),
    father: familyMemberSchema,
    mother: familyMemberSchema,
    brothers: z.array(familyMemberSchema).default([]),
    additionalNotes: z.string().trim().max(1000).default(""),
  }),
  professionDetails: z.object({
    occupation: z.string().trim().max(120).default(""),
    companyOrBusiness: z.string().trim().max(160).default(""),
    designation: z.string().trim().max(120).default(""),
    workAddress: z.string().trim().max(300).default(""),
    details: z.string().trim().max(600).default(""),
  }),
  pravrutiDetails: z.object({
    currentPravruti: z.string().trim().max(200).default(""),
    mandalOrCenter: z.string().trim().max(160).default(""),
    responsibilities: z.string().trim().max(600).default(""),
  }),
  utsavSamaiyaSeva: z
    .array(
      z.object({
        utsavName: z.string().trim().min(1, "Utsav name is required.").max(160),
        year: z.string().trim().max(20).default(""),
        sevaRole: z.string().trim().max(160).default(""),
        notes: z.string().trim().max(400).default(""),
      })
    )
    .default([]),
  educationDetails: z.object({
    highestQualification: z.string().trim().max(120).default(""),
    degree: z.string().trim().max(160).default(""),
    institution: z.string().trim().max(200).default(""),
    passingYear: z.string().trim().max(20).default(""),
    details: z.string().trim().max(400).default(""),
  }),
  skills: z.array(z.string().trim().min(1).max(60)).default([]),
  skillsNotes: z.string().trim().max(600).default(""),
  achievements: z
    .array(
      z.object({
        title: z.string().trim().min(1, "Achievement title is required.").max(180),
        year: z.string().trim().max(20).default(""),
        description: z.string().trim().max(500).default(""),
      })
    )
    .default([]),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;
  return NextResponse.json({ user });
}

export async function PUT(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  if (user.role === "ADMIN") {
    return NextResponse.json(
      { error: "Admin accounts are managed via Admin Settings, not the member profile form." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = profileUpdateSchema.parse(body);

    if (!isValidIndianMobile(parsed.mobile)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number (+91)." },
        { status: 400 }
      );
    }

    const normalizedMobile = normalizeIndianMobile(parsed.mobile);
    const normalizeOptionalMobile = (val: string) =>
      val ? normalizeIndianMobile(val) : "";

    const updated = await User.findByIdAndUpdate(
      user._id,
      {
        $set: {
          name: parsed.name,
          email: parsed.email,
          mobile: normalizedMobile,
          city: parsed.city,
          dateOfBirth: parsed.dateOfBirth ? new Date(parsed.dateOfBirth) : null,
          currentAddress: parsed.currentAddress,
          ...(parsed.liveLocation
            ? {
                liveLocation: {
                  latitude: parsed.liveLocation.latitude ?? null,
                  longitude: parsed.liveLocation.longitude ?? null,
                  accuracy: parsed.liveLocation.accuracy ?? null,
                  capturedAt: parsed.liveLocation.capturedAt
                    ? new Date(parsed.liveLocation.capturedAt)
                    : null,
                  mapUrl:
                    parsed.liveLocation.latitude != null &&
                    parsed.liveLocation.longitude != null
                      ? `https://maps.google.com/?q=${parsed.liveLocation.latitude},${parsed.liveLocation.longitude}`
                      : "",
                },
              }
            : {}),
          family: {
            maritalStatus: parsed.family.maritalStatus,
            marriageDate:
              parsed.family.maritalStatus === "MARRIED" && parsed.family.marriageDate
                ? new Date(parsed.family.marriageDate)
                : null,
            father: {
              ...parsed.family.father,
              mobile: normalizeOptionalMobile(parsed.family.father.mobile),
            },
            mother: {
              ...parsed.family.mother,
              mobile: normalizeOptionalMobile(parsed.family.mother.mobile),
            },
            brothers: parsed.family.brothers
              .filter((b) => b.name || b.mobile || b.profession)
              .map((b) => ({
                ...b,
                mobile: normalizeOptionalMobile(b.mobile),
              })),
            additionalNotes: parsed.family.additionalNotes,
          },
          professionDetails: parsed.professionDetails,
          pravrutiDetails: parsed.pravrutiDetails,
          utsavSamaiyaSeva: parsed.utsavSamaiyaSeva,
          educationDetails: parsed.educationDetails,
          skills: parsed.skills,
          skillsNotes: parsed.skillsNotes,
          achievements: parsed.achievements,
        },
      },
      { new: true, runValidators: true }
    )
      .select("-passwordHash")
      .populate("gosthiGroup", "name code city zone")
      .lean();

    return NextResponse.json({ user: updated ? sanitizeUser(updated) : null });
  } catch (err) {
    return handleApiError(err, "Failed to update profile.");
  }
}
