import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";
import { PHOTO_STATUSES, USER_ROLES, type PhotoStatus, type UserRole } from "@/lib/constants";

export interface IFamilyMember {
  name: string;
  mobile: string;
  profession: string;
}

export interface IUtsavSeva {
  utsavName: string;
  year: string;
  sevaRole: string;
  notes?: string;
}

export interface IAchievementItem {
  title: string;
  year: string;
  description?: string;
}

export interface IUser {
  _id: Types.ObjectId;
  ytkId: string;
  name: string;
  email?: string;
  mobile: string;
  passwordHash: string;
  mustChangePassword: boolean;
  role: UserRole;
  isActive: boolean;
  batch?: string;
  city?: string;
  dateOfBirth?: Date | null;
  gosthiGroup?: Types.ObjectId | { _id: Types.ObjectId; name: string; code: string; city: string; zone?: string } | null;
  photo: {
    url: string;
    publicId: string;
    status: PhotoStatus;
    rejectionReason?: string;
    uploadedAt?: Date | null;
    verifiedBy?: Types.ObjectId | null;
    verifiedAt?: Date | null;
  };
  currentAddress?: string;
  liveLocation?: {
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    capturedAt?: Date | null;
    mapUrl?: string;
  };
  family: {
    maritalStatus: "UNMARRIED" | "MARRIED" | "OTHER";
    marriageDate?: Date | null;
    father: IFamilyMember;
    mother: IFamilyMember;
    brothers: IFamilyMember[];
    additionalNotes?: string;
  };
  professionDetails: {
    occupation: string;
    companyOrBusiness: string;
    designation: string;
    workAddress: string;
    details: string;
  };
  pravrutiDetails: {
    currentPravruti: string;
    mandalOrCenter: string;
    responsibilities: string;
  };
  utsavSamaiyaSeva: IUtsavSeva[];
  educationDetails: {
    highestQualification: string;
    degree: string;
    institution: string;
    passingYear: string;
    details: string;
  };
  skills: string[];
  skillsNotes?: string;
  achievements: IAchievementItem[];
  createdAt: Date;
  updatedAt: Date;
}

export type IUserDocument = IUser & Document;

const FamilyMemberSchema = new Schema<IFamilyMember>(
  {
    name: { type: String, default: "", trim: true },
    mobile: { type: String, default: "", trim: true },
    profession: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const UtsavSevaSchema = new Schema<IUtsavSeva>(
  {
    utsavName: { type: String, required: true, trim: true },
    year: { type: String, default: "", trim: true },
    sevaRole: { type: String, default: "", trim: true },
    notes: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const AchievementSchema = new Schema<IAchievementItem>(
  {
    title: { type: String, required: true, trim: true },
    year: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    ytkId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    mobile: { type: String, required: true, unique: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    mustChangePassword: { type: Boolean, default: true },
    role: { type: String, enum: USER_ROLES, required: true, default: "SEVAK", index: true },
    isActive: { type: Boolean, default: true },
    batch: { type: String, default: "", trim: true, index: true },
    city: { type: String, default: "", trim: true },
    dateOfBirth: { type: Date, default: null },
    gosthiGroup: {
      type: Schema.Types.ObjectId,
      ref: "GosthiGroup",
      default: null,
      index: true,
    },
    photo: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
      status: { type: String, enum: PHOTO_STATUSES, default: "NONE" },
      rejectionReason: { type: String, default: "" },
      uploadedAt: { type: Date, default: null },
      verifiedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
      verifiedAt: { type: Date, default: null },
    },
    currentAddress: { type: String, default: "", trim: true },
    liveLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      accuracy: { type: Number, default: null },
      capturedAt: { type: Date, default: null },
      mapUrl: { type: String, default: "" },
    },
    family: {
      maritalStatus: {
        type: String,
        enum: ["UNMARRIED", "MARRIED", "OTHER"],
        default: "UNMARRIED",
      },
      marriageDate: { type: Date, default: null },
      father: { type: FamilyMemberSchema, default: () => ({}) },
      mother: { type: FamilyMemberSchema, default: () => ({}) },
      brothers: { type: [FamilyMemberSchema], default: () => [] },
      additionalNotes: { type: String, default: "" },
    },
    professionDetails: {
      occupation: { type: String, default: "" },
      companyOrBusiness: { type: String, default: "" },
      designation: { type: String, default: "" },
      workAddress: { type: String, default: "" },
      details: { type: String, default: "" },
    },
    pravrutiDetails: {
      currentPravruti: { type: String, default: "" },
      mandalOrCenter: { type: String, default: "" },
      responsibilities: { type: String, default: "" },
    },
    utsavSamaiyaSeva: { type: [UtsavSevaSchema], default: () => [] },
    educationDetails: {
      highestQualification: { type: String, default: "" },
      degree: { type: String, default: "" },
      institution: { type: String, default: "" },
      passingYear: { type: String, default: "" },
      details: { type: String, default: "" },
    },
    skills: { type: [String], default: () => [] },
    skillsNotes: { type: String, default: "" },
    achievements: { type: [AchievementSchema], default: () => [] },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
