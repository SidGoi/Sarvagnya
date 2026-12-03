import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IMaterialRow {
  cells: string[];
}

export interface IMaterialLink {
  title: string;
  kind: "PDF" | "BOX" | "LINK";
  url: string;
  publicId?: string;
  fileSizeLabel?: string;
}

export interface IMonthlyGosthi {
  _id: Types.ObjectId;
  month: number;
  year: number;
  title: string;
  theme?: string;
  description?: string;
  dueWindowStart?: Date | null;
  dueWindowEnd?: Date | null;
  materialTable: {
    columns: string[];
    rows: IMaterialRow[];
  };
  materialLinks: IMaterialLink[];
  isPublished: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const MaterialRowSchema = new Schema<IMaterialRow>(
  {
    cells: { type: [String], default: [] },
  },
  { _id: false }
);

const MaterialLinkSchema = new Schema<IMaterialLink>(
  {
    title: { type: String, required: true, trim: true },
    kind: { type: String, enum: ["PDF", "BOX", "LINK"], default: "PDF" },
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "" },
    fileSizeLabel: { type: String, default: "" },
  },
  { _id: false }
);

const MonthlyGosthiSchema = new Schema<IMonthlyGosthi>(
  {
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2020, max: 2100 },
    title: { type: String, required: true, trim: true },
    theme: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    dueWindowStart: { type: Date, default: null },
    dueWindowEnd: { type: Date, default: null },
    materialTable: {
      columns: { type: [String], default: ["Topic / Section", "Duration", "Key Points", "Reference"] },
      rows: { type: [MaterialRowSchema], default: [] },
    },
    materialLinks: { type: [MaterialLinkSchema], default: [] },
    isPublished: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

MonthlyGosthiSchema.index({ year: 1, month: 1 }, { unique: true });

export const MonthlyGosthi: Model<IMonthlyGosthi> =
  mongoose.models.MonthlyGosthi ||
  mongoose.model<IMonthlyGosthi>("MonthlyGosthi", MonthlyGosthiSchema);
