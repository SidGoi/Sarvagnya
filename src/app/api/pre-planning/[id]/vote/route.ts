import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { PrePlanningPoll } from "@/models/PrePlanningPoll";
import { getGroupIdString, handleApiError } from "@/lib/api-utils";

const voteSchema = z.object({
  choice: z.union([z.literal(1), z.literal(2)]),
  note: z.string().trim().max(250).optional().default(""),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const { choice, note } = voteSchema.parse(body);

    const poll = await PrePlanningPoll.findById(id);
    if (!poll) {
      return NextResponse.json({ error: "Poll not found." }, { status: 404 });
    }

    if (poll.status !== "OPEN") {
      return NextResponse.json(
        { error: "Voting is closed because this Gosthi date has been finalized." },
        { status: 400 }
      );
    }

    const userGroupId = getGroupIdString(user.gosthiGroup);

    if (user.role !== "ADMIN" && poll.gosthiGroup.toString() !== userGroupId) {
      return NextResponse.json(
        { error: "You can only vote on polls for your own Gosthi Group." },
        { status: 403 }
      );
    }

    const existingIdx = poll.votes.findIndex(
      (v) => v.user.toString() === user._id.toString()
    );

    if (existingIdx >= 0) {
      poll.votes[existingIdx].choice = choice;
      poll.votes[existingIdx].note = note;
      poll.votes[existingIdx].votedAt = new Date();
    } else {
      poll.votes.push({
        user: user._id,
        choice,
        note,
        votedAt: new Date(),
      });
    }

    await poll.save();

    const updated = await PrePlanningPoll.findById(poll._id)
      .populate("votes.user", "name ytkId role")
      .lean();

    return NextResponse.json({ poll: updated });
  } catch (err) {
    return handleApiError(err, "Failed to submit vote.");
  }
}
