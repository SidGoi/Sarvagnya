import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { PrePlanningPoll } from "@/models/PrePlanningPoll";
import { Announcement } from "@/models/Announcement";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";
import { getGroupIdString, handleApiError } from "@/lib/api-utils";

const finalizeSchema = z.object({
  finalChoice: z.union([z.literal(1), z.literal(2)]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser(["SANCHALAK", "ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { finalChoice } = finalizeSchema.parse(body);

    const poll = await PrePlanningPoll.findById(id);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found." }, { status: 404 });
    }

    const userGroupId = getGroupIdString(user.gosthiGroup);

    if (user.role !== "ADMIN" && poll.gosthiGroup.toString() !== userGroupId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const chosenOption = finalChoice === 1 ? poll.optionOne : poll.optionTwo;
    poll.status = "FINALIZED";
    poll.finalChoice = finalChoice;
    poll.finalScheduledAt = chosenOption.dateTime;
    await poll.save();

    if (poll.announcementId) {
      await Announcement.findByIdAndUpdate(poll.announcementId, {
        $set: {
          title: `Confirmed Gosthi Schedule: ${poll.title}`,
          content: `Final Gosthi date confirmed: ${new Date(
            chosenOption.dateTime
          ).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })} (${chosenOption.label})${chosenOption.venue ? ` at ${chosenOption.venue}` : ""}.`,
          eventDate: chosenOption.dateTime,
        },
      });
    }

    const members = await User.find({
      gosthiGroup: poll.gosthiGroup,
      isActive: true,
      _id: { $ne: user._id },
    })
      .select("_id")
      .lean();

    await dispatchNotifications({
      recipientIds: members.map((m) => m._id),
      title: `Gosthi Date Confirmed: ${poll.title}`,
      body: `Scheduled on ${new Date(chosenOption.dateTime).toLocaleDateString("en-IN")} (${chosenOption.label}).`,
      type: "GOSTHI",
      link: "/dashboard/announcements",
    });

    const updated = await PrePlanningPoll.findById(poll._id)
      .populate("gosthiGroup", "name code city")
      .populate("createdBy", "name ytkId")
      .populate("votes.user", "name ytkId role")
      .lean();

    return NextResponse.json({ poll: updated });
  } catch (err) {
    return handleApiError(err, "Failed to finalize Gosthi date.");
  }
}
