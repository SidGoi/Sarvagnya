import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IAttendanceEntry {
  user: Types.ObjectId;
  ytkId: string;
  name: string;
  role: string;
  status: "PRESENT" | "ABSENT" | "EXCUSED";
  remarks?: string;
}

export interface IAheval {
  _id: Types.ObjectId;
  gosthiGroup: Types.ObjectId;
  monthlyGosthi?: Types.ObjectId | null;
  month: number;
  year: number;
  submittedBy: Types.ObjectId;
  gosthiDate: Date;
  startTime?: string;
  endTime?: string;
  venue: string;
  hostName?: string;
  attendance: IAttendanceEntry[];
  totalMembers: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  topicsCovered: string;
  keyTakeaways?: string;
  specialHighlights?: string;
  prasangShared?: string;
  nextPlannedDate?: Date | null;
  groupPhoto?: {
    url?: string;
    publicId?: string;
  };
  customFields: { label: string; value: string }[];
  status: "DRAFT" | "SUBMITTED";
  createdAt: Date;
  updatedAt: Date;
}

const AttendanceEntrySchema = new Schema<IAttendanceEntry>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    ytkId: { type: String, required: true },
    name: { type: String, required: true },
    role: { type: String, required: true },
    status: { type: String, enum: ["PRESENT", "ABSENT", "EXCUSED"], default: "PRESENT" },
    remarks: { type: String, default: "" },
  },
  { _id: false }
);

const CustomFieldSchema = new Schema<{ label: string; value: string }>(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const AhevalSchema = new Schema<IAheval>(
  {
    gosthiGroup: { type: Schema.Types.ObjectId, ref: "GosthiGroup", required: true, index: true },
    monthlyGosthi: { type: Schema.Types.ObjectId, ref: "MonthlyGosthi", default: null },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2020, max: 2100 },
    submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    gosthiDate: { type: Date, required: true },
    startTime: { type: String, default: "" },
    endTime: { type: String, default: "" },
    venue: { type: String, required: true, trim: true },
    hostName: { type: String, default: "", trim: true },
    attendance: { type: [AttendanceEntrySchema], default: [] },
    totalMembers: { type: Number, default: 0 },
    presentCount: { type: Number, default: 0 },
    absentCount: { type: Number, default: 0 },
    excusedCount: { type: Number, default: 0 },
    topicsCovered: { type: String, required: true, trim: true },
    keyTakeaways: { type: String, default: "", trim: true },
    specialHighlights: { type: String, default: "", trim: true },
    prasangShared: { type: String, default: "", trim: true },
    nextPlannedDate: { type: Date, default: null },
    groupPhoto: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },
    customFields: { type: [CustomFieldSchema], default: [] },
    status: { type: String, enum: ["DRAFT", "SUBMITTED"], default: "SUBMITTED" },
  },
  { timestamps: true }
);

AhevalSchema.index({ gosthiGroup: 1, year: 1, month: 1 }, { unique: true });

export const Aheval: Model<IAheval> =
  mongoose.models.Aheval || mongoose.model<IAheval>("Aheval", AhevalSchema);
