"use client";

import { useMemo, useState } from "react";
import { Cake, CheckCircle2, MapPin, Search, ShieldAlert, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ROLE_LABELS, type PhotoStatus, type UserRole } from "@/lib/constants";

export interface DirectoryMemberItem {
  _id: string;
  ytkId: string;
  name: string;
  city?: string;
  dateOfBirth?: string | null;
  role: UserRole;
  batch?: string;
  mobile?: string;
  photo?: {
    url?: string;
    status?: PhotoStatus;
  };
  gosthiGroup?: {
    _id: string;
    name: string;
    code: string;
  } | null;
}

function formatDob(dob?: string | null): string {
  if (!dob) return "Not updated";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "Not updated";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function MemberDirectoryGrid({
  title,
  subtitle,
  members,
  emptyMessage,
  showRoleBadge = true,
}: {
  title: string;
  subtitle: string;
  members: DirectoryMemberItem[];
  emptyMessage: string;
  showRoleBadge?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("ALL");

  const cities = useMemo(() => {
    const set = new Set<string>();
    members.forEach((m) => {
      if (m.city) set.add(m.city);
    });
    return Array.from(set).sort();
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.ytkId.toLowerCase().includes(q) ||
        (m.city || "").toLowerCase().includes(q);
      const matchesCity = cityFilter === "ALL" || (m.city || "") === cityFilter;
      return matchesSearch && matchesCity;
    });
  }, [members, search, cityFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Badge variant="secondary" className="w-fit px-3 py-1 text-xs">
          <Users className="size-3.5" />
          {members.length} Member{members.length === 1 ? "" : "s"}
        </Badge>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, YTK ID, or City..."
            className="pl-9"
          />
        </div>
        {cities.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <Badge
              variant={cityFilter === "ALL" ? "default" : "outline"}
              className="cursor-pointer px-2.5 py-1"
              onClick={() => setCityFilter("ALL")}
            >
              All Cities
            </Badge>
            {cities.map((c) => (
              <Badge
                key={c}
                variant={cityFilter === c ? "default" : "outline"}
                className="cursor-pointer px-2.5 py-1"
                onClick={() => setCityFilter(c)}
              >
                {c}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {members.length === 0 ? emptyMessage : "No members match your search filter."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <Card key={member._id} className="overflow-hidden transition-shadow hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Avatar className="size-16 shrink-0 border-2 border-primary/15">
                    <AvatarImage
                      src={member.photo?.url || undefined}
                      alt={member.name}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-primary/10 text-base font-bold text-primary">
                      {getInitials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-semibold text-foreground">{member.name}</h3>
                      {member.photo?.status === "VERIFIED" ? (
                        <span title="Photo Verified by Admin">
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                        </span>
                      ) : member.photo?.status === "PENDING" ? (
                        <span title="Photo Pending Verification">
                          <ShieldAlert className="size-4 shrink-0 text-amber-500" />
                        </span>
                      ) : null}
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">{member.ytkId}</p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {showRoleBadge && (
                        <Badge variant="secondary" className="text-[11px]">
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      )}
                      {member.batch && (
                        <Badge variant="outline" className="text-[11px]">
                          {member.batch}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">
                      {member.city || "City not set"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Cake className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">
                      {formatDob(member.dateOfBirth)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
