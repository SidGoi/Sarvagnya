"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MemberDirectoryGrid,
  type DirectoryMemberItem,
} from "@/components/shared/MemberDirectoryGrid";
import type { GosthiGroupRef } from "@/types/models";

export default function GosthiMatesPage() {
  const [group, setGroup] = useState<GosthiGroupRef | null>(null);
  const [members, setMembers] = useState<DirectoryMemberItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/directory/gosthi-mates", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setGroup(data.group || null);
          setMembers(data.members || []);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <MemberDirectoryGrid
      title="My Gosthi Mates"
      subtitle={
        group
          ? `${group.name} (${group.code}) — Sanchalak, Sah Sanchalaks & Sevaks`
          : "You are not assigned to a Gosthi Group yet."
      }
      members={members}
      emptyMessage="No Gosthi group members found."
    />
  );
}
