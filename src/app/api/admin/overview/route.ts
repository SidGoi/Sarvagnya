import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { User } from "@/models/User";
import { GosthiGroup } from "@/models/GosthiGroup";
import { MonthlyGosthi } from "@/models/MonthlyGosthi";
import { Aheval } from "@/models/Aheval";
import { Announcement } from "@/models/Announcement";
import { PrasangLekhan } from "@/models/PrasangLekhan";
import { GunLekhan } from "@/models/GunLekhan";
import { handleApiError } from "@/lib/api-utils";

export async function GET() {
  const { errorResponse } = await requireApiUser(["ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const [
      totalUsers,
      sanchalakCount,
      sahSanchalakCount,
      sevakCount,
      pendingPhotoCount,
      groupCount,
      materialCount,
      currentMonthAhevalCount,
      announcementCount,
      prasangCount,
      gunCount,
      recentAhevals,
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ role: "SANCHALAK", isActive: true }),
      User.countDocuments({ role: "SAH_SANCHALAK", isActive: true }),
      User.countDocuments({ role: "SEVAK", isActive: true }),
      User.countDocuments({ "photo.status": "PENDING", isActive: true }),
      GosthiGroup.countDocuments({ isActive: true }),
      MonthlyGosthi.countDocuments(),
      Aheval.countDocuments({ month: currentMonth, year: currentYear, status: "SUBMITTED" }),
      Announcement.countDocuments(),
      PrasangLekhan.countDocuments(),
      GunLekhan.countDocuments(),
      Aheval.find()
        .populate("gosthiGroup", "name code")
        .populate("submittedBy", "name ytkId")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        sanchalakCount,
        sahSanchalakCount,
        sevakCount,
        pendingPhotoCount,
        groupCount,
        materialCount,
        currentMonthAhevalCount,
        announcementCount,
        prasangCount,
        gunCount,
      },
      recentAhevals,
    });
  } catch (err) {
    return handleApiError(err, "Failed to load admin overview.");
  }
}
