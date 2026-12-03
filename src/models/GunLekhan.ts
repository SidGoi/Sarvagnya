import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IGunLekhan {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  gosthiGroup?: Types.ObjectId | null;
  subjectUser?: Types.ObjectId | null;
  subjectName: string;
  virtues: string[];
  observationDate: Date;
  description: string;
  visibility: "GROUP" | "ALL" | "PRIVATE";
  createdAt: Date;
  updatedAt: Date;
}

const GunLekhanSchema = new Schema<IGunLekhan>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    gosthiGroup: { type: Schema.Types.ObjectId, ref: "GosthiGroup", default: null, index: true },
    subjectUser: { type: Schema.Types.ObjectId, ref: "User", default: null },
    subjectName: { type: String, required: true, trim: true },
    virtues: { type: [String], default: [] },
    observationDate: { type: Date, required: true },
    description: { type: String, required: true, trim: true },
    visibility: {
      type: String,
      enum: ["GROUP", "ALL", "PRIVATE"],
      default: "GROUP",
    },
  },
  { timestamps: true }
);

export const GunLekhan: Model<IGunLekhan> =
  mongoose.models.GunLekhan ||
  mongoose.model<IGunLekhan>("GunLekhan", GunLekhanSchema);
