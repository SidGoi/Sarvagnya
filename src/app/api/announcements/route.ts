import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { Announcement } from "@/models/Announcement";
import { User } from "@/models/User";
import { dispatchNotifications } from "@/lib/notifications";
import { handleApiError } from "@/lib/api-utils";

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, "Title is required.").max(200),
  content: z.string().trim().min(5, "Announcement content is required.").max(4000),
  category: z.enum(["GENERAL", "EVENT", "URGENT"]).default("GENERAL"),
  targetAudience: z.enum(["ALL", "ROLE", "GROUP"]).default("ALL"),
  targetRoles: z.array(z.string()).default([]),
  targetGroup: z.string().nullable().optional(),
  eventDate: z.string().nullable().optional(),
  attachmentUrl: z.string().optional().default(""),
  attachmentPublicId: z.string().optional().default(""),
  attachmentName: z.string().optional().default(""),
  isPinned: z.boolean().default(false),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  try {
    const groupId =
      user.gosthiGroup && typeof user.gosthiGroup === "object" && "_id" in user.gosthiGroup
        ? user.gosthiGroup._id
        : user.gosthiGroup;

    let filter: Record<string, unknown> = {};
    if (user.role !== "ADMIN") {
      const orClauses: Record<string, unknown>[] = [
        { targetAudience: "ALL" },
        { targetAudience: "ROLE", targetRoles: user.role },
      ];
      if (groupId) {
        orClauses.push({ targetAudience: "GROUP", targetGroup: groupId });
      }
      filter = { $or: orClauses };
    }

    const announcements = await Announcement.find(filter)
      .populate("createdBy", "name ytkId role")
      .populate("targetGroup", "name code")
      .populate({
        path: "pollId",
        populate: { path: "votes.user", select: "name ytkId role" },
      })
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(60)
      .lean();

    return NextResponse.json({ announcements });
  } catch (err) {
    return handleApiError(err, "Failed to load announcements.");
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createAnnouncementSchema.parse(body);

    const announcement = await Announcement.create({
      title: parsed.title,
      content: parsed.content,
      category: parsed.category,
      targetAudience: parsed.targetAudience,
      targetRoles: parsed.targetAudience === "ROLE" ? parsed.targetRoles : [],
      targetGroup: parsed.targetAudience === "GROUP" ? parsed.targetGroup || null : null,
      eventDate: parsed.eventDate ? new Date(parsed.eventDate) : null,
      attachmentUrl: parsed.attachmentUrl,
      attachmentPublicId: parsed.attachmentPublicId,
      attachmentName: parsed.attachmentName,
      isPinned: parsed.isPinned,
      createdBy: user._id,
    });

    const recipientQuery: Record<string, unknown> = { isActive: true, _id: { $ne: user._id } };
    if (parsed.targetAudience === "ROLE" && parsed.targetRoles.length > 0) {
      recipientQuery.role = { $in: parsed.targetRoles };
    } else if (parsed.targetAudience === "GROUP" && parsed.targetGroup) {
      recipientQuery.gosthiGroup = parsed.targetGroup;
    }

    const recipients = await User.find(recipientQuery).select("_id").lean();
    await dispatchNotifications({
      recipientIds: recipients.map((r) => r._id),
      title: `Announcement: ${announcement.title}`,
      body: announcement.content.slice(0, 140),
      type: "ANNOUNCEMENT",
      link: "/dashboard/announcements",
    });

    const populated = await Announcement.findById(announcement._id)
      .populate("createdBy", "name ytkId role")
      .populate("targetGroup", "name code")
      .lean();

    return NextResponse.json({ announcement: populated }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "Failed to publish announcement.");
  }
}
