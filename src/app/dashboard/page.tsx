"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Megaphone,
  ShieldAlert,
  UserCircle2,
  Users,
  UsersRound,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PollVoteCard } from "@/components/shared/PollVoteCard";
import { ROLE_LABELS } from "@/lib/constants";
import type { AnnouncementDTO, PrePlanningPollDTO, UserDTO } from "@/types/models";

export default function DashboardHomePage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [polls, setPolls] = useState<PrePlanningPollDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [meRes, annRes, pollRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/announcements", { cache: "no-store" }),
        fetch("/api/pre-planning", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (annRes.ok) {
        const ann = await annRes.json();
        setAnnouncements((ann.announcements || []).slice(0, 3));
      }
      if (pollRes.ok) {
        const p = await pollRes.json();
        setPolls((p.polls || []).slice(0, 2));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      </div>
    );
  }

  const isSanchalak = user.role === "SANCHALAK";
  const openPolls = polls.filter((p) => p.status === "OPEN");

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="border-primary/20 bg-gradient-to-r from-amber-50 via-card to-orange-50/40">
        <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{ROLE_LABELS[user.role]}</Badge>
              <Badge variant="outline" className="font-mono">
                {user.ytkId}
              </Badge>
              {user.batch && <Badge variant="secondary">{user.batch}</Badge>}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Jay Swaminarayan, {user.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {user.gosthiGroup && typeof user.gosthiGroup === "object"
                ? `Gosthi Group: ${user.gosthiGroup.name} (${user.gosthiGroup.code})`
                : "Not yet assigned to a Gosthi Group"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {user.role !== "ADMIN" && (
              <Link href="/dashboard/profile">
                <Button variant="outline" size="sm">
                  <UserCircle2 className="size-4" /> Edit Profile
                </Button>
              </Link>
            )}
            {isSanchalak && (
              <Link href="/dashboard/aheval">
                <Button size="sm">
                  <ClipboardCheck className="size-4" /> Submit Aheval
                </Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Photo Verification Status Alert */}
      {user.role !== "ADMIN" && user.photo?.status !== "VERIFIED" && (
        <Card className="border-amber-300 bg-amber-50/60">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-700" />
              <div className="text-sm">
                <p className="font-semibold text-amber-950">
                  {user.photo?.status === "PENDING"
                    ? "Your profile photo is awaiting Admin verification."
                    : user.photo?.status === "REJECTED"
                    ? `Photo rejected: ${user.photo.rejectionReason || "Please upload a new photo."}`
                    : "Upload your current photo for Admin verification."}
                </p>
                <p className="text-xs text-amber-800">
                  Keep your profile, live location, and family details up to date before the monthly Gosthi.
                </p>
              </div>
            </div>
            <Link href="/dashboard/profile">
              <Button size="sm" variant="secondary">
                Update Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Quick Menu Shortcuts */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { title: "My Batch List", desc: "Photo, Name, City & Birth Date", href: "/dashboard/batch-list", icon: Users },
          { title: "My Gosthi Mate", desc: "Members of your Gosthi group", href: "/dashboard/gosthi-mates", icon: UsersRound },
          { title: "Prasang Lekhan", desc: "Write & read inspiring incidents", href: "/dashboard/prasang-lekhan", icon: BookOpen },
          { title: "Gun Lekhan", desc: "Appreciate virtues in peers", href: "/dashboard/gun-lekhan", icon: Award },
          { title: "Announcements", desc: "Admin updates & date polls", href: "/dashboard/announcements", icon: Megaphone },
          ...(isSanchalak
            ? [
                { title: "Meeting Material", desc: "Monthly table, PDF & Box links", href: "/dashboard/material", icon: FileSpreadsheet },
                { title: "Pre Planning", desc: "Schedule Gosthi via 2-date poll", href: "/dashboard/pre-planning", icon: CalendarClock },
                { title: "Aheval & Attendance", desc: "Post-Gosthi attendance & report", href: "/dashboard/aheval", icon: ClipboardCheck },
              ]
            : [{ title: "My Profile", desc: "Photo, address, family & seva", href: "/dashboard/profile", icon: UserCircle2 }]),
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="group">
              <Card className="h-full transition-all group-hover:border-primary/40 group-hover:shadow-md">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Active Pre-Planning Polls */}
      {openPolls.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold tracking-tight flex items-center gap-2">
            <CalendarClock className="size-5 text-primary" />
            Active Gosthi Date Poll — Cast Your Vote
          </h2>
          <div className="grid gap-4">
            {openPolls.map((poll) => (
              <PollVoteCard
                key={poll._id}
                poll={poll}
                currentUserId={user._id}
                canFinalize={isSanchalak}
                onUpdated={(updated) =>
                  setPolls((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent Announcements */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-lg">Latest Announcements</CardTitle>
            <CardDescription>Updates from Admin &amp; your Gosthi Group</CardDescription>
          </div>
          <Link href="/dashboard/announcements">
            <Button variant="ghost" size="sm">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {announcements.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No announcements right now.
            </p>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann._id}
                className="flex flex-col gap-1 rounded-xl border bg-muted/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {ann.category}
                    </Badge>
                    <span className="font-semibold text-sm">{ann.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(ann.createdAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{ann.content}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {user.photo?.status === "VERIFIED" && (
        <div className="flex items-center gap-2 text-xs text-emerald-700">
          <CheckCircle2 className="size-4" />
          Profile photo verified by Admin.
        </div>
      )}
    </div>
  );
}
