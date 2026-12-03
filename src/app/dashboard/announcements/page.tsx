"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, Megaphone, Pin, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { PollVoteCard } from "@/components/shared/PollVoteCard";
import type { AnnouncementDTO, PrePlanningPollDTO, UserDTO } from "@/types/models";
import { toast } from "sonner";

export default function AnnouncementsPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Admin Create State
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<"GENERAL" | "EVENT" | "URGENT">("GENERAL");
  const [targetAudience, setTargetAudience] = useState<"ALL" | "ROLE">("ALL");
  const [targetRole, setTargetRole] = useState("SANCHALAK");
  const [eventDate, setEventDate] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [meRes, annRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/announcements", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (annRes.ok) {
        const data = await annRes.json();
        setAnnouncements(data.announcements || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          category,
          targetAudience,
          targetRoles: targetAudience === "ROLE" ? [targetRole] : [],
          eventDate: eventDate || null,
          isPinned,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish announcement.");
      toast.success("Announcement published & notifications sent!");
      setAnnouncements((prev) => [data.announcement, ...prev]);
      setTitle("");
      setContent("");
      setEventDate("");
      setIsPinned(false);
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/announcements/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAnnouncements((prev) => prev.filter((a) => a._id !== id));
      toast.success("Announcement removed.");
    }
  }

  function updatePollInsideAnnouncement(updatedPoll: PrePlanningPollDTO) {
    setAnnouncements((prev) =>
      prev.map((ann) =>
        ann.pollId && ann.pollId._id === updatedPoll._id
          ? { ...ann, pollId: updatedPoll }
          : ann
      )
    );
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Megaphone className="size-6 text-primary" /> Announcements
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin
              ? "Broadcast announcements, upcoming events, and urgent notices with device notifications."
              : "View official announcements from Admin and vote in your group's Gosthi Date Polls."}
          </p>
        </div>

        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button>
                  <Plus className="size-4" /> New Announcement
                </Button>
              }
            />
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Publish Announcement</DialogTitle>
                <DialogDescription>
                  Sends an announcement and alerts targeted users on their devices.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePublish} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="annTitle">Title *</Label>
                  <Input
                    id="annTitle"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={category}
                      onValueChange={(v) =>
                        v && setCategory(v as "GENERAL" | "EVENT" | "URGENT")
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GENERAL">General</SelectItem>
                        <SelectItem value="EVENT">Event / Samaiya</SelectItem>
                        <SelectItem value="URGENT">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Target Audience</Label>
                    <Select
                      value={targetAudience}
                      onValueChange={(v) => v && setTargetAudience(v as "ALL" | "ROLE")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Members</SelectItem>
                        <SelectItem value="ROLE">Specific Role</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {targetAudience === "ROLE" && (
                  <div className="space-y-1.5">
                    <Label>Target Role</Label>
                    <Select value={targetRole} onValueChange={(v) => v && setTargetRole(v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SANCHALAK">Sanchalaks Only</SelectItem>
                        <SelectItem value="SAH_SANCHALAK">Sah Sanchalaks Only</SelectItem>
                        <SelectItem value="SEVAK">Sevaks Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="annEventDate">Event Date (optional)</Label>
                  <Input
                    id="annEventDate"
                    type="datetime-local"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="annContent">Message *</Label>
                  <Textarea
                    id="annContent"
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border p-3">
                  <Label htmlFor="pinSwitch">Pin to top</Label>
                  <Switch id="pinSwitch" checked={isPinned} onCheckedChange={setIsPinned} />
                </div>

                <DialogFooter>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Publishing..." : "Publish & Notify"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {announcements.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No announcements available right now.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => (
            <div key={ann._id} className="space-y-3">
              <Card className={ann.isPinned ? "border-primary/40" : ""}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {ann.isPinned && (
                          <Badge className="gap-1">
                            <Pin className="size-3" /> Pinned
                          </Badge>
                        )}
                        <Badge
                          variant={ann.category === "URGENT" ? "destructive" : "secondary"}
                        >
                          {ann.category}
                        </Badge>
                        {ann.targetGroup && (
                          <Badge variant="outline">{ann.targetGroup.name}</Badge>
                        )}
                      </div>
                      <CardTitle className="text-lg">{ann.title}</CardTitle>
                      <CardDescription className="text-xs">
                        Published by {ann.createdBy?.name || "Admin"} on{" "}
                        {new Date(ann.createdAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </CardDescription>
                    </div>
                    {isAdmin && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleDelete(ann._id)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="whitespace-pre-line text-sm leading-relaxed">{ann.content}</p>
                  {ann.eventDate && (
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium">
                      <Calendar className="size-3.5 text-primary" />
                      Event Date:{" "}
                      {new Date(ann.eventDate).toLocaleString("en-IN", {
                        dateStyle: "full",
                        timeStyle: "short",
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {ann.pollId && (
                <PollVoteCard
                  poll={ann.pollId}
                  currentUserId={user._id}
                  canFinalize={user.role === "SANCHALAK"}
                  onUpdated={updatePollInsideAnnouncement}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
