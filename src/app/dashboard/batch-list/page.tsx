"use client";

import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MemberDirectoryGrid,
  type DirectoryMemberItem,
} from "@/components/shared/MemberDirectoryGrid";

export default function BatchListPage() {
  const [batch, setBatch] = useState("");
  const [members, setMembers] = useState<DirectoryMemberItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/directory/batch", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setBatch(data.batch || "");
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
      title="My Batch List"
      subtitle={
        batch
          ? `Showing Photo, Name, City & Birth Date for all Sevaks in ${batch}.`
          : "Your batch has not been assigned yet."
      }
      members={members}
      emptyMessage="No batch members found yet."
    />
  );
}
