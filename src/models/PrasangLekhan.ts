import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IPrasangLekhan {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  gosthiGroup?: Types.ObjectId | null;
  batch?: string;
  title: string;
  incidentDate: Date;
  category: string;
  place?: string;
  content: string;
  mediaUrl?: string;
  mediaPublicId?: string;
  visibility: "GROUP" | "BATCH" | "ALL" | "PRIVATE";
  createdAt: Date;
  updatedAt: Date;
}

const PrasangLekhanSchema = new Schema<IPrasangLekhan>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    gosthiGroup: { type: Schema.Types.ObjectId, ref: "GosthiGroup", default: null, index: true },
    batch: { type: String, default: "", trim: true },
    title: { type: String, required: true, trim: true },
    incidentDate: { type: Date, required: true },
    category: { type: String, default: "Inspiration", trim: true },
    place: { type: String, default: "", trim: true },
    content: { type: String, required: true, trim: true },
    mediaUrl: { type: String, default: "" },
    mediaPublicId: { type: String, default: "" },
    visibility: {
      type: String,
      enum: ["GROUP", "BATCH", "ALL", "PRIVATE"],
      default: "GROUP",
    },
  },
  { timestamps: true }
);

export const PrasangLekhan: Model<IPrasangLekhan> =
  mongoose.models.PrasangLekhan ||
  mongoose.model<IPrasangLekhan>("PrasangLekhan", PrasangLekhanSchema);
