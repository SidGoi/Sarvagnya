import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IPollOption {
  dateTime: Date;
  label: string;
  venue?: string;
}

export interface IPollVote {
  user: Types.ObjectId;
  choice: 1 | 2;
  note?: string;
  votedAt: Date;
}

export interface IPrePlanningPoll {
  _id: Types.ObjectId;
  gosthiGroup: Types.ObjectId;
  monthlyGosthi?: Types.ObjectId | null;
  month: number;
  year: number;
  title: string;
  message?: string;
  venue?: string;
  optionOne: IPollOption;
  optionTwo: IPollOption;
  votes: IPollVote[];
  status: "OPEN" | "FINALIZED" | "CANCELLED";
  finalChoice?: 1 | 2 | null;
  finalScheduledAt?: Date | null;
  announcementId?: Types.ObjectId | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PollOptionSchema = new Schema<IPollOption>(
  {
    dateTime: { type: Date, required: true },
    label: { type: String, required: true, trim: true },
    venue: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const PollVoteSchema = new Schema<IPollVote>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    choice: { type: Number, enum: [1, 2], required: true },
    note: { type: String, default: "", trim: true },
    votedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const PrePlanningPollSchema = new Schema<IPrePlanningPoll>(
  {
    gosthiGroup: { type: Schema.Types.ObjectId, ref: "GosthiGroup", required: true, index: true },
    monthlyGosthi: { type: Schema.Types.ObjectId, ref: "MonthlyGosthi", default: null },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true, min: 2020, max: 2100 },
    title: { type: String, required: true, trim: true },
    message: { type: String, default: "", trim: true },
    venue: { type: String, default: "", trim: true },
    optionOne: { type: PollOptionSchema, required: true },
    optionTwo: { type: PollOptionSchema, required: true },
    votes: { type: [PollVoteSchema], default: [] },
    status: { type: String, enum: ["OPEN", "FINALIZED", "CANCELLED"], default: "OPEN" },
    finalChoice: { type: Number, enum: [1, 2], default: null },
    finalScheduledAt: { type: Date, default: null },
    announcementId: { type: Schema.Types.ObjectId, ref: "Announcement", default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const PrePlanningPoll: Model<IPrePlanningPoll> =
  mongoose.models.PrePlanningPoll ||
  mongoose.model<IPrePlanningPoll>("PrePlanningPoll", PrePlanningPollSchema);
