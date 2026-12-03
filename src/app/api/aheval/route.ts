import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { Aheval } from "@/models/Aheval";
import { User } from "@/models/User";
import { handleApiError } from "@/lib/api-utils";

const attendanceEntrySchema = z.object({
  user: z.string().min(1),
  ytkId: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  status: z.enum(["PRESENT", "ABSENT", "EXCUSED"]),
  remarks: z.string().trim().max(250).optional().default(""),
});

const ahevalSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  gosthiDate: z.string().min(1, "Gosthi date is required."),
  startTime: z.string().trim().max(30).default(""),
  endTime: z.string().trim().max(30).default(""),
  venue: z.string().trim().min(2, "Venue is required.").max(240),
  hostName: z.string().trim().max(150).default(""),
  attendance: z.array(attendanceEntrySchema).min(1, "Attendance list is required."),
  topicsCovered: z.string().trim().min(5, "Please describe topics covered.").max(3000),
  keyTakeaways: z.string().trim().max(3000).default(""),
  specialHighlights: z.string().trim().max(2000).default(""),
  prasangShared: z.string().trim().max(2000).default(""),
  nextPlannedDate: z.string().nullable().optional(),
  groupPhoto: z
    .object({
      url: z.string().optional().default(""),
      publicId: z.string().optional().default(""),
    })
    .optional(),
  customFields: z
    .array(
      z.object({
        label: z.string().trim().min(1),
        value: z.string().trim().default(""),
      })
    )
    .default([]),
  status: z.enum(["DRAFT", "SUBMITTED"]).default("SUBMITTED"),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser(["SANCHALAK", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    if (user.role === "SANCHALAK" && !groupId) {
      return NextResponse.json({ ahevals: [], groupMembers: [] });
    }

    const query = user.role === "ADMIN" ? {} : { gosthiGroup: groupId };

    const [ahevals, groupMembers] = await Promise.all([
      Aheval.find(query)
        .populate("gosthiGroup", "name code city")
        .populate("submittedBy", "name ytkId")
        .sort({ year: -1, month: -1, createdAt: -1 })
        .lean(),
      groupId
        ? User.find({ gosthiGroup: groupId, isActive: true, role: { $ne: "ADMIN" } })
            .select("ytkId name role photo city")
            .sort({ role: 1, name: 1 })
            .lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({ ahevals, groupMembers });
  } catch (err) {
    return handleApiError(err, "Failed to load Aheval records.");
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["SANCHALAK"]);
  if (errorResponse) return errorResponse;

  try {
    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    if (!groupId) {
      return NextResponse.json(
        { error: "You must be assigned to a Gosthi Group to submit an Aheval." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = ahevalSchema.parse(body);

    const presentCount = parsed.attendance.filter((a) => a.status === "PRESENT").length;
    const absentCount = parsed.attendance.filter((a) => a.status === "ABSENT").length;
    const excusedCount = parsed.attendance.filter((a) => a.status === "EXCUSED").length;

    const aheval = await Aheval.findOneAndUpdate(
      { gosthiGroup: groupId, month: parsed.month, year: parsed.year },
      {
        $set: {
          gosthiGroup: groupId,
          month: parsed.month,
          year: parsed.year,
          submittedBy: user._id,
          gosthiDate: new Date(parsed.gosthiDate),
          startTime: parsed.startTime,
          endTime: parsed.endTime,
          venue: parsed.venue,
          hostName: parsed.hostName,
          attendance: parsed.attendance,
          totalMembers: parsed.attendance.length,
          presentCount,
          absentCount,
          excusedCount,
          topicsCovered: parsed.topicsCovered,
          keyTakeaways: parsed.keyTakeaways,
          specialHighlights: parsed.specialHighlights,
          prasangShared: parsed.prasangShared,
          nextPlannedDate: parsed.nextPlannedDate ? new Date(parsed.nextPlannedDate) : null,
          groupPhoto: parsed.groupPhoto ?? { url: "", publicId: "" },
          customFields: parsed.customFields,
          status: parsed.status,
        },
      },
      { upsert: true, new: true, runValidators: true }
    )
      .populate("gosthiGroup", "name code city")
      .populate("submittedBy", "name ytkId")
      .lean();

    return NextResponse.json({ aheval }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to submit Aheval.");
  }
}
