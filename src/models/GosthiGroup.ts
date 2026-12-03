import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IGosthiGroup {
  _id: Types.ObjectId;
  name: string;
  code: string;
  city: string;
  zone?: string;
  description?: string;
  sanchalak?: Types.ObjectId | null;
  sahSanchalaks: Types.ObjectId[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const GosthiGroupSchema = new Schema<IGosthiGroup>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    city: { type: String, required: true, trim: true },
    zone: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    sanchalak: { type: Schema.Types.ObjectId, ref: "User", default: null },
    sahSanchalaks: [{ type: Schema.Types.ObjectId, ref: "User" }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const GosthiGroup: Model<IGosthiGroup> =
  mongoose.models.GosthiGroup ||
  mongoose.model<IGosthiGroup>("GosthiGroup", GosthiGroupSchema);
