"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, CalendarClock, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Skeleton } from "@/components/ui/skeleton";
import { PollVoteCard } from "@/components/shared/PollVoteCard";
import { MONTH_NAMES } from "@/lib/constants";
import type { PrePlanningPollDTO, UserDTO } from "@/types/models";
import { toast } from "sonner";

export default function PrePlanningPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [polls, setPolls] = useState<PrePlanningPollDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [title, setTitle] = useState("");
  const [venue, setVenue] = useState("");
  const [message, setMessage] = useState("");
  const [opt1Date, setOpt1Date] = useState("");
  const [opt1Label, setOpt1Label] = useState("Option 1");
  const [opt2Date, setOpt2Date] = useState("");
  const [opt2Label, setOpt2Label] = useState("Option 2");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [meRes, pollRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/pre-planning", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (pollRes.ok) {
        const data = await pollRes.json();
        setPolls(data.polls || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/pre-planning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          year,
          title,
          venue,
          message,
          optionOne: { dateTime: opt1Date, label: opt1Label, venue },
          optionTwo: { dateTime: opt2Date, label: opt2Label, venue },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create poll.");
      toast.success(
        "Pre-Planning poll created! Announcement posted & group devices notified."
      );
      setPolls((prev) => [data.poll, ...prev]);
      setDialogOpen(false);
      setTitle("");
      setMessage("");
      setOpt1Date("");
      setOpt2Date("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create poll.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    );
  }

  const canCreate = user.role === "SANCHALAK";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <CalendarClock className="size-6 text-primary" /> Pre Planning — Schedule Gosthi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a 2-date Gosthi poll. It automatically publishes an Announcement and sends device notifications to your group members.
          </p>
        </div>

        {canCreate && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button>
                  <Plus className="size-4" /> New 2-Date Gosthi Poll
                </Button>
              }
            />
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Schedule Monthly Gosthi (2-Date Poll)</DialogTitle>
                <DialogDescription>
                  Propose two candidate dates for your Gosthi group. Sah Sanchalaks &amp; Sevaks will receive an announcement + notification to vote.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreatePoll} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Month</Label>
                    <Select
                      value={String(month)}
                      onValueChange={(v) => v && setMonth(Number(v))}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_NAMES.map((m, idx) => (
                          <SelectItem key={m} value={String(idx + 1)}>
                            {m}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ppYear">Year</Label>
                    <Input
                      id="ppYear"
                      type="number"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ppTitle">Poll Title *</Label>
                  <Input
                    id="ppTitle"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. December Monthly Gosthi Date Poll"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ppVenue">Proposed Venue</Label>
                  <Input
                    id="ppVenue"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Center / Host residence"
                  />
                </div>

                <div className="grid gap-3 rounded-xl border p-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Option 1 Label</Label>
                    <Input
                      value={opt1Label}
                      onChange={(e) => setOpt1Label(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Option 1 Date &amp; Time *</Label>
                    <Input
                      type="datetime-local"
                      value={opt1Date}
                      onChange={(e) => setOpt1Date(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 rounded-xl border p-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Option 2 Label</Label>
                    <Input
                      value={opt2Label}
                      onChange={(e) => setOpt2Label(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Option 2 Date &amp; Time *</Label>
                    <Input
                      type="datetime-local"
                      value={opt2Date}
                      onChange={(e) => setOpt2Date(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ppMsg">Message to Group</Label>
                  <Textarea
                    id="ppMsg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Please cast your vote by Friday evening..."
                  />
                </div>

                <DialogFooter>
                  <Button type="submit" disabled={submitting}>
                    <BellRing className="size-4" />
                    {submitting ? "Sending Poll..." : "Create Poll & Notify Group"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {polls.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No Pre-Planning polls created yet. Create a 2-date poll to schedule your monthly Gosthi.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => (
            <PollVoteCard
              key={poll._id}
              poll={poll}
              currentUserId={user._id}
              canFinalize={user.role === "SANCHALAK" || user.role === "ADMIN"}
              onUpdated={(updated) =>
                setPolls((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
