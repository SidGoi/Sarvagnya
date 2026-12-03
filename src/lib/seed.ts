import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { User } from "@/models/User";
import { GosthiGroup } from "@/models/GosthiGroup";
import { MonthlyGosthi } from "@/models/MonthlyGosthi";
import { Announcement } from "@/models/Announcement";
import { PrePlanningPoll } from "@/models/PrePlanningPoll";
import { PrasangLekhan } from "@/models/PrasangLekhan";
import { GunLekhan } from "@/models/GunLekhan";
import { Notification } from "@/models/Notification";

export interface SeedSummary {
  created: boolean;
  message: string;
  credentials: { role: string; ytkId: string; mobile: string; password: string; firstLogin: boolean }[];
}

const SEED_CREDENTIALS = [
  { role: "Sevak (Aarav Parmar Demo)", ytkId: "YTK2027F001", mobile: "+919810000731", password: "Password@123", firstLogin: false },
  { role: "Admin", ytkId: "ADMIN-01", mobile: "+919000000001", password: "Password@123", firstLogin: false },
  { role: "Sanchalak (Navrangpura)", ytkId: "YTK-101", mobile: "+919876543101", password: "Password@123", firstLogin: false },
  { role: "Sah Sanchalak", ytkId: "YTK-102", mobile: "+919876543102", password: "Password@123", firstLogin: false },
  { role: "Sevak (Ready)", ytkId: "YTK-103", mobile: "+919876543103", password: "Password@123", firstLogin: false },
  { role: "Sevak (First-Time Login Demo)", ytkId: "YTK-104", mobile: "+919876543104", password: "Password@123", firstLogin: true },
];

export async function runSeedData(): Promise<SeedSummary> {
  await connectDB();

  const existingAdmin = await User.findOne({ ytkId: "ADMIN-01" });
  if (existingAdmin) {
    return {
      created: false,
      message: "Database already seeded. Use the sample credentials below to sign in.",
      credentials: SEED_CREDENTIALS,
    };
  }

  const passwordHash = await hashPassword("Password@123");

  const admin = await User.create({
    ytkId: "ADMIN-01",
    name: "Sarvagnya Admin",
    email: "admin@sarvagnya.org",
    mobile: "+919000000001",
    passwordHash,
    mustChangePassword: false,
    role: "ADMIN",
    city: "Ahmedabad",
    batch: "Core Team",
  });

  const group1 = await GosthiGroup.create({
    name: "Navrangpura Gosthi Mandal",
    code: "GRP-AHM-01",
    city: "Ahmedabad",
    zone: "West Zone",
    description: "Monthly YTK Gosthi group for Navrangpura & CG Road Sevaks.",
  });

  const group2 = await GosthiGroup.create({
    name: "Maninagar Gosthi Mandal",
    code: "GRP-AHM-02",
    city: "Ahmedabad",
    zone: "South Zone",
    description: "Monthly YTK Gosthi group for Maninagar & Kankaria Sevaks.",
  });

  const sanchalak1 = await User.create({
    ytkId: "YTK-101",
    name: "Harshil Patel",
    email: "harshil.patel@example.com",
    mobile: "+919876543101",
    passwordHash,
    mustChangePassword: false,
    role: "SANCHALAK",
    batch: "Batch 2023",
    city: "Ahmedabad",
    dateOfBirth: new Date("1997-08-14"),
    gosthiGroup: group1._id,
    currentAddress: "B-304, Shanti Residency, Navrangpura, Ahmedabad 380009",
    photo: { url: "", publicId: "", status: "NONE" },
    professionDetails: {
      occupation: "Software Architect",
      companyOrBusiness: "Sarvagnya Tech",
      designation: "Lead Engineer",
      workAddress: "SG Highway, Ahmedabad",
      details: "Leading cloud architecture initiatives.",
    },
    pravrutiDetails: {
      currentPravruti: "Gosthi Coordination & Youth Satsang",
      mandalOrCenter: "Navrangpura Mandal",
      responsibilities: "Monthly Gosthi Sanchalan & Aheval Reporting",
    },
    educationDetails: {
      highestQualification: "B.Tech",
      degree: "Computer Engineering",
      institution: "LD College of Engineering",
      passingYear: "2019",
      details: "",
    },
    skills: ["Leadership", "Public Speaking", "Mentoring"],
  });

  const sah1 = await User.create({
    ytkId: "YTK-102",
    name: "Dhruv Shah",
    email: "dhruv.shah@example.com",
    mobile: "+919876543102",
    passwordHash,
    mustChangePassword: false,
    role: "SAH_SANCHALAK",
    batch: "Batch 2023",
    city: "Ahmedabad",
    dateOfBirth: new Date("1999-03-22"),
    gosthiGroup: group1._id,
    currentAddress: "14, Swastik Society, Navrangpura, Ahmedabad",
    professionDetails: {
      occupation: "Chartered Accountant",
      companyOrBusiness: "Shah & Associates",
      designation: "Partner",
      workAddress: "Ashram Road, Ahmedabad",
      details: "",
    },
    skills: ["Finance", "Event Organization"],
  });

  const sah2 = await User.create({
    ytkId: "YTK-105",
    name: "Kishan Mehta",
    email: "kishan.mehta@example.com",
    mobile: "+919876543105",
    passwordHash,
    mustChangePassword: false,
    role: "SAH_SANCHALAK",
    batch: "Batch 2024",
    city: "Gandhinagar",
    dateOfBirth: new Date("2000-11-09"),
    gosthiGroup: group1._id,
    currentAddress: "Sector 11, Gandhinagar",
    skills: ["Audio-Visual Seva", "Hospitality"],
  });

  const sevak1 = await User.create({
    ytkId: "YTK-103",
    name: "Pratham Desai",
    email: "pratham.desai@example.com",
    mobile: "+919876543103",
    passwordHash,
    mustChangePassword: false,
    role: "SEVAK",
    batch: "Batch 2023",
    city: "Ahmedabad",
    dateOfBirth: new Date("2001-05-19"),
    gosthiGroup: group1._id,
    currentAddress: "22, Gulbai Tekra, Ahmedabad",
    family: {
      maritalStatus: "UNMARRIED",
      father: { name: "Rameshbhai Desai", mobile: "+919825011223", profession: "Textile Business" },
      mother: { name: "Nainaben Desai", mobile: "+919825011224", profession: "Homemaker" },
      brothers: [{ name: "Meet Desai", mobile: "+919825011225", profession: "UI/UX Designer" }],
      additionalNotes: "Joint family living in Ahmedabad.",
    },
    educationDetails: {
      highestQualification: "MBA",
      degree: "Business Analytics",
      institution: "Gujarat University",
      passingYear: "2023",
      details: "",
    },
    skills: ["Design", "Communication", "Seva Planning"],
    utsavSamaiyaSeva: [
      { utsavName: "Pramukh Swami Maharaj Shatabdi Mahotsav", year: "2022", sevaRole: "Guest Hospitality", notes: "30 days full-time seva" },
    ],
  });

  await User.create({
    ytkId: "YTK-104",
    name: "Neel Trivedi",
    email: "neel.trivedi@example.com",
    mobile: "+919876543104",
    passwordHash,
    mustChangePassword: true,
    role: "SEVAK",
    batch: "Batch 2024",
    city: "Vadodara",
    dateOfBirth: new Date("2002-01-12"),
    gosthiGroup: group1._id,
    currentAddress: "Alkapuri, Vadodara",
  });

  const aaravSevak = await User.create({
    ytkId: "YTK2027F001",
    name: "Aarav Kiritbhai Parmar",
    email: "aarav.parmar001@ytkportal.in",
    mobile: "+919810000731",
    passwordHash,
    mustChangePassword: false,
    role: "SEVAK",
    batch: "2027F",
    city: "Vadodara",
    dateOfBirth: new Date("1998-01-03"),
    gosthiGroup: group1._id,
    photo: {
      url: "https://res.cloudinary.com/dlm33mfxl/image/upload/v1796044597/ytk/latest_photos/ogwhyydzm5ciohscsav7.jpg",
      publicId: "ytk/latest_photos/ogwhyydzm5ciohscsav7",
      status: "VERIFIED",
      uploadedAt: new Date(),
      verifiedAt: new Date(),
    },
    currentAddress:
      "11, Swaminarayan Avenue, Alkapuri, Vadodara City, Vadodara, Gujarat, India - 390007",
    family: {
      maritalStatus: "UNMARRIED",
      father: {
        name: "Kiritbhai Parmar",
        mobile: "+919720000613",
        profession: "Farmer (Agriculture)",
      },
      mother: { name: "", mobile: "", profession: "" },
      brothers: [],
      additionalNotes:
        "Satsang Status: By Birth • BAPS ID: BAPS27F001 (Satsangi Since 2006) • Referee: Haribhakt Kiritbhai Parmar (+919630000521)",
    },
    professionDetails: {
      occupation: "Project Manager",
      companyOrBusiness: "Infosys Ltd.",
      designation: "Project Manager",
      workAddress: "Vadodara / Gujarat",
      details: "Industry: Manufacturing • Specialization: Data & Analytics",
    },
    pravrutiDetails: {
      currentPravruti: "Registered Karyakar — Active weekly sabha seva",
      mandalOrCenter: "Atladara Mandir (Alkapuri, Vadodara)",
      responsibilities:
        "Sant Nirdeshak: P. Munivatsal Swami • Nirdeshak: Kiritbhai Shah • Inspired by Lakshya Prajapati (YTK2026F012)",
    },
    educationDetails: {
      highestQualification: "B.Com",
      degree: "B.Com (Civil Engineering)",
      institution: "Vadodara",
      passingYear: "2019",
      details: "First Class",
    },
    skills: ["Harmonium (Intermediate)", "Mandir Sabha Seva", "Data & Analytics"],
    skillsNotes: "2 Years Harmonium Mandir Sabha Seva; Languages: Gujarati, English, Hindi.",
  });

  await User.create({
    ytkId: "YTK2026F012",
    name: "Lakshya Prajapati",
    email: "lakshya.prajapati@ytkportal.in",
    mobile: "+919810000732",
    passwordHash,
    mustChangePassword: false,
    role: "SEVAK",
    batch: "2027F",
    city: "Vadodara",
    dateOfBirth: new Date("1997-11-18"),
    gosthiGroup: group1._id,
    currentAddress: "Alkapuri, Vadodara, Gujarat",
  });

  const sanchalak2 = await User.create({
    ytkId: "YTK-201",
    name: "Maitri Dave",
    email: "maitri.dave@example.com",
    mobile: "+919876543201",
    passwordHash,
    mustChangePassword: false,
    role: "SANCHALAK",
    batch: "Batch 2023",
    city: "Ahmedabad",
    dateOfBirth: new Date("1998-09-05"),
    gosthiGroup: group2._id,
  });

  const sah3 = await User.create({
    ytkId: "YTK-202",
    name: "Yashraj Jadeja",
    email: "yashraj.jadeja@example.com",
    mobile: "+919876543202",
    passwordHash,
    mustChangePassword: false,
    role: "SAH_SANCHALAK",
    batch: "Batch 2024",
    city: "Ahmedabad",
    dateOfBirth: new Date("2000-07-28"),
    gosthiGroup: group2._id,
  });

  await GosthiGroup.findByIdAndUpdate(group1._id, {
    $set: { sanchalak: sanchalak1._id, sahSanchalaks: [sah1._id, sah2._id] },
  });
  await GosthiGroup.findByIdAndUpdate(group2._id, {
    $set: { sanchalak: sanchalak2._id, sahSanchalaks: [sah3._id] },
  });

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const monthlyGosthi = await MonthlyGosthi.create({
    month: currentMonth,
    year: currentYear,
    title: "Monthly Gosthi — Ekta & Seva Bhav",
    theme: "Growing together through Samp, Suhradbhav, and Seva",
    description:
      "Official Sanchalak briefing pack for this month's Gosthi. Please review the structured discussion table and download the attached PDF & Box resources before conducting the Gosthi.",
    dueWindowStart: new Date(currentYear, currentMonth - 1, 1),
    dueWindowEnd: new Date(currentYear, currentMonth - 1, 25),
    materialTable: {
      columns: ["Session Segment", "Duration", "Facilitator", "Key Discussion Points"],
      rows: [
        { cells: ["Prarthna & Dhoon", "10 mins", "All Members", "Begin with collective prarthna and silence."] },
        { cells: ["Vachanamrut / Prasang Manan", "20 mins", "Sanchalak", "Read Prasang 4 from booklet and reflect on daily seva."] },
        { cells: ["Group Sharing & Gun Lekhan", "25 mins", "Sah Sanchalak & Sevaks", "Each member shares 1 virtue observed in a fellow Sevak."] },
        { cells: ["Upcoming Seva Planning", "15 mins", "Sanchalak", "Finalize Samaiya Seva roster and next month date."] },
      ],
    },
    materialLinks: [
      {
        title: "Monthly Gosthi Sanchalan Booklet (Box Folder)",
        kind: "BOX",
        url: "https://app.box.com/s/sarvagnya-gosthi-sample-material",
        fileSizeLabel: "Box Link",
      },
      {
        title: "Discussion Guide & Reference Notes (Sample PDF Link)",
        kind: "PDF",
        url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileSizeLabel: "PDF Reference",
      },
    ],
    isPublished: true,
    createdBy: admin._id,
  });

  const globalAnnouncement = await Announcement.create({
    title: "Monthly Gosthi Cycle Open — Photo Verification Reminder",
    content:
      "Jay Swaminarayan! All Sevaks, Sah Sanchalaks, and Sanchalaks are requested to update their profile details and upload a clear current photo for Admin verification before this month's Gosthi.",
    category: "GENERAL",
    targetAudience: "ALL",
    isPinned: true,
    createdBy: admin._id,
  });

  const option1Date = new Date(currentYear, currentMonth - 1, 14, 19, 30);
  const option2Date = new Date(currentYear, currentMonth - 1, 21, 19, 30);

  const poll = await PrePlanningPoll.create({
    gosthiGroup: group1._id,
    monthlyGosthi: monthlyGosthi._id,
    month: currentMonth,
    year: currentYear,
    title: "Navrangpura Mandal — Monthly Gosthi Schedule Poll",
    message: "Please vote for your preferred evening date for this month's Gosthi.",
    venue: "BAPS Center, Navrangpura",
    optionOne: { dateTime: option1Date, label: "Option 1 (7:30 PM)", venue: "Navrangpura Hall" },
    optionTwo: { dateTime: option2Date, label: "Option 2 (7:30 PM)", venue: "Navrangpura Hall" },
    votes: [{ user: sah1._id, choice: 1, votedAt: new Date() }],
    status: "OPEN",
    createdBy: sanchalak1._id,
  });

  const pollAnnouncement = await Announcement.create({
    title: `Gosthi Date Poll: ${poll.title}`,
    content:
      "Sanchalak Harshil Patel has proposed two candidate dates for this month's Gosthi. Please cast your vote directly below!",
    category: "GOSTHI_POLL",
    targetAudience: "GROUP",
    targetGroup: group1._id,
    pollId: poll._id,
    createdBy: sanchalak1._id,
  });

  poll.announcementId = pollAnnouncement._id;
  await poll.save();

  await PrasangLekhan.create({
    author: sevak1._id,
    gosthiGroup: group1._id,
    batch: "Batch 2023",
    title: "Power of Quiet Seva During Samaiya",
    incidentDate: new Date(currentYear, currentMonth - 2, 18),
    category: "Seva",
    place: "Ahmedabad",
    content:
      "During the recent Samaiya preparations, witnessing senior Sevaks cheerfully manage late-night water and cleanliness arrangements without seeking credit deeply inspired our entire batch.",
    visibility: "GROUP",
  });

  await GunLekhan.create({
    author: sah1._id,
    gosthiGroup: group1._id,
    subjectUser: sevak1._id,
    subjectName: "Pratham Desai",
    virtues: ["Punctuality", "Humility", "Team Spirit"],
    observationDate: new Date(currentYear, currentMonth - 1, 2),
    description:
      "Always arrives 15 minutes early to set up seating and audio before Gosthi begins, and welcomes new batch members warmly.",
    visibility: "GROUP",
  });

  await Notification.insertMany([
    {
      recipient: sevak1._id,
      title: globalAnnouncement.title,
      body: "Admin published a new announcement.",
      type: "ANNOUNCEMENT",
      link: "/dashboard/announcements",
      isRead: false,
    },
    {
      recipient: sevak1._id,
      title: poll.title,
      body: "Your Sanchalak created a 2-date poll for this month's Gosthi. Vote now!",
      type: "POLL",
      link: "/dashboard/announcements",
      isRead: false,
    },
    {
      recipient: aaravSevak._id,
      title: globalAnnouncement.title,
      body: "Admin published a new announcement.",
      type: "ANNOUNCEMENT",
      link: "/dashboard/announcements",
      isRead: false,
    },
    {
      recipient: aaravSevak._id,
      title: poll.title,
      body: "Your Sanchalak created a 2-date poll for this month's Gosthi. Vote now!",
      type: "POLL",
      link: "/dashboard/announcements",
      isRead: false,
    },
  ]);

  return {
    created: true,
    message: "Database seeded successfully with sample Admin, Gosthi Groups, Users (including YTK2027F001), Monthly Material, Poll, and Lekhan records.",
    credentials: SEED_CREDENTIALS,
  };
}
