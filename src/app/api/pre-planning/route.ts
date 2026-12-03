import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { PrePlanningPoll } from "@/models/PrePlanningPoll";
import { Announcement } from "@/models/Announcement";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";
import { MONTH_NAMES } from "@/lib/constants";

const createPollSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  title: z.string().trim().min(3, "Poll title is required.").max(180),
  message: z.string().trim().max(1500).default(""),
  venue: z.string().trim().max(250).default(""),
  optionOne: z.object({
    dateTime: z.string().min(1, "Option 1 date & time is required."),
    label: z.string().trim().min(1, "Option 1 label is required.").max(120),
    venue: z.string().trim().max(200).optional().default(""),
  }),
  optionTwo: z.object({
    dateTime: z.string().min(1, "Option 2 date & time is required."),
    label: z.string().trim().min(1, "Option 2 label is required.").max(120),
    venue: z.string().trim().max(200).optional().default(""),
  }),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    let query: Record<string, unknown> = {};
    if (user.role !== "ADMIN") {
      if (!groupId) {
        return NextResponse.json({ polls: [] });
      }
      query = { gosthiGroup: groupId };
    }

    const polls = await PrePlanningPoll.find(query)
      .populate("gosthiGroup", "name code city")
      .populate("createdBy", "name ytkId")
      .populate("votes.user", "name ytkId role")
      .sort({ year: -1, month: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({ polls });
  } catch (err) {
    return handleApiError(err, "Failed to load Pre-Planning polls.");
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
        { error: "You must be assigned to a Gosthi Group to create Pre-Planning polls." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = createPollSchema.parse(body);

    const poll = await PrePlanningPoll.create({
      gosthiGroup: groupId,
      month: parsed.month,
      year: parsed.year,
      title: parsed.title,
      message: parsed.message,
      venue: parsed.venue,
      optionOne: {
        dateTime: new Date(parsed.optionOne.dateTime),
        label: parsed.optionOne.label,
        venue: parsed.optionOne.venue || parsed.venue,
      },
      optionTwo: {
        dateTime: new Date(parsed.optionTwo.dateTime),
        label: parsed.optionTwo.label,
        venue: parsed.optionTwo.venue || parsed.venue,
      },
      createdBy: user._id,
    });

    const announcement = await Announcement.create({
      title: `Gosthi Pre-Planning Poll (${MONTH_NAMES[parsed.month - 1]} ${parsed.year}): ${parsed.title}`,
      content:
        parsed.message ||
        `Please vote between the two proposed Gosthi dates so we can confirm ${MONTH_NAMES[parsed.month - 1]}'s Gosthi schedule.`,
      category: "GOSTHI_POLL",
      targetAudience: "GROUP",
      targetGroup: groupId,
      pollId: poll._id,
      createdBy: user._id,
      isPinned: true,
    });

    poll.announcementId = announcement._id;
    await poll.save();

    const groupMembers = await User.find({
      gosthiGroup: groupId,
      isActive: true,
      _id: { $ne: user._id },
    })
      .select("_id")
      .lean();

    await dispatchNotifications({
      recipientIds: groupMembers.map((m) => m._id),
      title: `New Gosthi Poll: ${parsed.title}`,
      body: `${user.name} shared 2 candidate dates for ${MONTH_NAMES[parsed.month - 1]} Gosthi. Tap to cast your vote.`,
      type: "POLL",
      link: "/dashboard/announcements",
    });

    const populated = await PrePlanningPoll.findById(poll._id)
      .populate("gosthiGroup", "name code city")
      .populate("createdBy", "name ytkId")
      .populate("votes.user", "name ytkId role")
      .lean();

    return NextResponse.json({ poll: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to create Pre-Planning poll.");
  }
}
