"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  Megaphone,
  ShieldCheck,
  UserCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTH_NAMES } from "@/lib/constants";
import type { AhevalDTO } from "@/types/models";

interface AdminStats {
  totalUsers: number;
  sanchalakCount: number;
  sahSanchalakCount: number;
  sevakCount: number;
  pendingPhotoCount: number;
  groupCount: number;
  materialCount: number;
  currentMonthAhevalCount: number;
  announcementCount: number;
  prasangCount: number;
  gunCount: number;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentAhevals, setRecentAhevals] = useState<AhevalDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setRecentAhevals(data.recentAhevals || []);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading || !stats) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="size-6 text-primary" /> Admin Control Center
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage YTK members, Gosthi groups, photo verifications, monthly materials, announcements, and Aheval reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/material">
            <Button size="sm">
              <FileSpreadsheet className="size-4" /> Upload Material
            </Button>
          </Link>
          <Link href="/dashboard/announcements">
            <Button size="sm" variant="outline">
              <Megaphone className="size-4" /> Post Announcement
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/dashboard/admin/users">
          <Card className="hover:border-primary/40 transition-colors">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Active Members</p>
                <Users className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-3xl font-bold">{stats.totalUsers}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stats.sanchalakCount} Sanchalak • {stats.sahSanchalakCount} Sah • {stats.sevakCount} Sevak
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/groups">
          <Card className="hover:border-primary/40 transition-colors">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Gosthi Groups</p>
                <UsersRound className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-3xl font-bold">{stats.groupCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stats.currentMonthAhevalCount} Aheval submitted this month
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/admin/photos">
          <Card
            className={`hover:border-primary/40 transition-colors ${
              stats.pendingPhotoCount > 0 ? "border-amber-300 bg-amber-50/40" : ""
            }`}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Photo Queue</p>
                <UserCheck className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-3xl font-bold">{stats.pendingPhotoCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pending Admin photo verification
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/dashboard/material">
          <Card className="hover:border-primary/40 transition-colors">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Monthly Materials</p>
                <FileSpreadsheet className="size-4 text-primary" />
              </div>
              <p className="mt-2 text-3xl font-bold">{stats.materialCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stats.announcementCount} announcements published
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Community Lekhan Summary + Recent Ahevals */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Community Pulse</CardTitle>
            <CardDescription>Prasang &amp; Gun Lekhan activity across batches</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/dashboard/prasang-lekhan"
              className="flex items-center justify-between rounded-xl border p-3.5 hover:bg-accent/40"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <BookOpen className="size-4 text-primary" /> Prasang Lekhan Entries
              </span>
              <Badge variant="secondary">{stats.prasangCount}</Badge>
            </Link>
            <Link
              href="/dashboard/gun-lekhan"
              className="flex items-center justify-between rounded-xl border p-3.5 hover:bg-accent/40"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <Award className="size-4 text-primary" /> Gun Lekhan Appreciations
              </span>
              <Badge variant="secondary">{stats.gunCount}</Badge>
            </Link>
            <Link
              href="/dashboard/aheval"
              className="flex items-center justify-between rounded-xl border p-3.5 hover:bg-accent/40"
            >
              <span className="flex items-center gap-2.5 text-sm font-medium">
                <ClipboardCheck className="size-4 text-primary" /> View All Ahevals
              </span>
              <Badge>Open</Badge>
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Aheval Submissions</CardTitle>
              <CardDescription>Latest monthly Gosthi reports from Sanchalaks</CardDescription>
            </div>
            <Link href="/dashboard/aheval">
              <Button size="sm" variant="ghost">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentAhevals.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No Ahevals submitted yet.
              </p>
            ) : (
              recentAhevals.map((ah) => (
                <div
                  key={ah._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">
                      {ah.gosthiGroup?.name || "Gosthi Group"} —{" "}
                      {MONTH_NAMES[ah.month - 1]} {ah.year}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Submitted by {ah.submittedBy?.name} • Venue: {ah.venue}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {ah.presentCount}/{ah.totalMembers} Present
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
