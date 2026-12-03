"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, UserCheck, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS, type PhotoStatus, type UserRole } from "@/lib/constants";
import { toast } from "sonner";

interface PhotoQueueItem {
  _id: string;
  ytkId: string;
  name: string;
  role: UserRole;
  batch?: string;
  city?: string;
  gosthiGroup?: { name: string; code: string } | null;
  photo: {
    url: string;
    status: PhotoStatus;
    rejectionReason?: string;
    uploadedAt?: string;
  };
}

export default function AdminPhotoVerificationPage() {
  const [queue, setQueue] = useState<PhotoQueueItem[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadQueue = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/photo-verifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setQueue(data.queue || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  async function decide(userId: string, decision: "VERIFIED" | "REJECTED") {
    const res = await fetch("/api/admin/photo-verifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        decision,
        rejectionReason: reasons[userId] || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Action failed.");
      return;
    }

    toast.success(
      decision === "VERIFIED" ? "Photo verified & member notified!" : "Photo rejected & member notified."
    );
    setQueue((prev) =>
      prev.map((item) => (item._id === userId ? { ...item, photo: data.photo } : item))
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <UserCheck className="size-6 text-primary" /> Photo Verification Queue
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review and verify member profile photos uploaded to Cloudinary.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      ) : queue.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No member photos uploaded yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {queue.map((item) => (
            <Card key={item._id} className="overflow-hidden">
              <div className="aspect-square w-full overflow-hidden bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.photo.url}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {item.ytkId} • {ROLE_LABELS[item.role]}
                    </p>
                  </div>
                  <Badge
                    variant={
                      item.photo.status === "VERIFIED"
                        ? "default"
                        : item.photo.status === "REJECTED"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {item.photo.status}
                  </Badge>
                </div>

                <Input
                  placeholder="Rejection reason (optional)"
                  value={reasons[item._id] || ""}
                  onChange={(e) =>
                    setReasons((prev) => ({ ...prev, [item._id]: e.target.value }))
                  }
                  className="h-8 text-xs"
                />

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    onClick={() => decide(item._id, "VERIFIED")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <CheckCircle2 className="size-4" /> Verify
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => decide(item._id, "REJECTED")}
                  >
                    <XCircle className="size-4" /> Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
