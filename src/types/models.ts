import type { PhotoStatus, UserRole } from "@/lib/constants";

export interface FamilyMemberDTO {
  name: string;
  mobile: string;
  profession: string;
}

export interface UtsavSevaDTO {
  utsavName: string;
  year: string;
  sevaRole: string;
  notes?: string;
}

export interface AchievementDTO {
  title: string;
  year: string;
  description?: string;
}

export interface GosthiGroupRef {
  _id: string;
  name: string;
  code: string;
  city: string;
  zone?: string;
}

export interface UserDTO {
  _id: string;
  ytkId: string;
  name: string;
  email?: string;
  mobile: string;
  mustChangePassword: boolean;
  role: UserRole;
  isActive: boolean;
  batch?: string;
  city?: string;
  dateOfBirth?: string | null;
  gosthiGroup?: GosthiGroupRef | null;
  photo: {
    url: string;
    publicId: string;
    status: PhotoStatus;
    rejectionReason?: string;
    uploadedAt?: string | null;
    verifiedAt?: string | null;
  };
  currentAddress?: string;
  liveLocation?: {
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    capturedAt?: string | null;
    mapUrl?: string;
  };
  family: {
    maritalStatus: "UNMARRIED" | "MARRIED" | "OTHER";
    marriageDate?: string | null;
    father: FamilyMemberDTO;
    mother: FamilyMemberDTO;
    brothers: FamilyMemberDTO[];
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
  utsavSamaiyaSeva: UtsavSevaDTO[];
  educationDetails: {
    highestQualification: string;
    degree: string;
    institution: string;
    passingYear: string;
    details: string;
  };
  skills: string[];
  skillsNotes?: string;
  achievements: AchievementDTO[];
  createdAt?: string;
}

export interface PollVoteDTO {
  user: { _id: string; name: string; ytkId: string; role: UserRole } | string;
  choice: 1 | 2;
  note?: string;
  votedAt: string;
}

export interface PrePlanningPollDTO {
  _id: string;
  gosthiGroup: GosthiGroupRef | string;
  month: number;
  year: number;
  title: string;
  message?: string;
  venue?: string;
  optionOne: { dateTime: string; label: string; venue?: string };
  optionTwo: { dateTime: string; label: string; venue?: string };
  votes: PollVoteDTO[];
  status: "OPEN" | "FINALIZED" | "CANCELLED";
  finalChoice?: 1 | 2 | null;
  finalScheduledAt?: string | null;
  createdBy?: { _id: string; name: string; ytkId: string };
  createdAt: string;
}

export interface AnnouncementDTO {
  _id: string;
  title: string;
  content: string;
  category: "GENERAL" | "EVENT" | "GOSTHI_POLL" | "URGENT";
  targetAudience: "ALL" | "ROLE" | "GROUP";
  targetRoles: string[];
  targetGroup?: GosthiGroupRef | null;
  pollId?: PrePlanningPollDTO | null;
  attachmentUrl?: string;
  attachmentName?: string;
  eventDate?: string | null;
  createdBy?: { name: string; ytkId: string; role: UserRole };
  isPinned: boolean;
  createdAt: string;
}

export interface MonthlyGosthiDTO {
  _id: string;
  month: number;
  year: number;
  title: string;
  theme?: string;
  description?: string;
  dueWindowStart?: string | null;
  dueWindowEnd?: string | null;
  materialTable: {
    columns: string[];
    rows: { cells: string[] }[];
  };
  materialLinks: {
    title: string;
    kind: "PDF" | "BOX" | "LINK";
    url: string;
    publicId?: string;
    fileSizeLabel?: string;
  }[];
  isPublished: boolean;
  createdBy?: { name: string; ytkId: string };
  createdAt: string;
}

export interface AhevalDTO {
  _id: string;
  gosthiGroup: GosthiGroupRef;
  month: number;
  year: number;
  submittedBy?: { name: string; ytkId: string };
  gosthiDate: string;
  startTime?: string;
  endTime?: string;
  venue: string;
  hostName?: string;
  attendance: {
    user: string;
    ytkId: string;
    name: string;
    role: string;
    status: "PRESENT" | "ABSENT" | "EXCUSED";
    remarks?: string;
  }[];
  totalMembers: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  topicsCovered: string;
  keyTakeaways?: string;
  specialHighlights?: string;
  prasangShared?: string;
  nextPlannedDate?: string | null;
  groupPhoto?: { url?: string; publicId?: string };
  customFields: { label: string; value: string }[];
  status: "DRAFT" | "SUBMITTED";
  createdAt: string;
}
