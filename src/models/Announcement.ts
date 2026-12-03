import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IAnnouncement {
  _id: Types.ObjectId;
  title: string;
  content: string;
  category: "GENERAL" | "EVENT" | "GOSTHI_POLL" | "URGENT";
  targetAudience: "ALL" | "ROLE" | "GROUP";
  targetRoles: string[];
  targetGroup?: Types.ObjectId | null;
  pollId?: Types.ObjectId | null;
  attachmentUrl?: string;
  attachmentPublicId?: string;
  attachmentName?: string;
  eventDate?: Date | null;
  createdBy: Types.ObjectId;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AnnouncementSchema = new Schema<IAnnouncement>(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["GENERAL", "EVENT", "GOSTHI_POLL", "URGENT"],
      default: "GENERAL",
    },
    targetAudience: {
      type: String,
      enum: ["ALL", "ROLE", "GROUP"],
      default: "ALL",
    },
    targetRoles: { type: [String], default: [] },
    targetGroup: { type: Schema.Types.ObjectId, ref: "GosthiGroup", default: null, index: true },
    pollId: { type: Schema.Types.ObjectId, ref: "PrePlanningPoll", default: null },
    attachmentUrl: { type: String, default: "" },
    attachmentPublicId: { type: String, default: "" },
    attachmentName: { type: String, default: "" },
    eventDate: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Announcement: Model<IAnnouncement> =
  mongoose.models.Announcement ||
  mongoose.model<IAnnouncement>("Announcement", AnnouncementSchema);
