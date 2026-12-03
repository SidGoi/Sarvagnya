import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface INotification {
  _id: Types.ObjectId;
  recipient: Types.ObjectId;
  title: string;
  body: string;
  type: "ANNOUNCEMENT" | "POLL" | "PHOTO_STATUS" | "GOSTHI";
  link?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["ANNOUNCEMENT", "POLL", "PHOTO_STATUS", "GOSTHI"],
      default: "ANNOUNCEMENT",
    },
    link: { type: String, default: "/dashboard/announcements" },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>("Notification", NotificationSchema);
