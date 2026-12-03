"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, Lock, MapPin, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PrePlanningPollDTO } from "@/types/models";
import { MONTH_NAMES } from "@/lib/constants";
import { toast } from "sonner";

export function PollVoteCard({
  poll,
  currentUserId,
  canFinalize = false,
  onUpdated,
}: {
  poll: PrePlanningPollDTO;
  currentUserId: string;
  canFinalize?: boolean;
  onUpdated?: (updated: PrePlanningPollDTO) => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const votes1 = poll.votes.filter((v) => v.choice === 1);
  const votes2 = poll.votes.filter((v) => v.choice === 2);
  const totalVotes = poll.votes.length;

  const myVote = poll.votes.find((v) => {
    const uid = typeof v.user === "string" ? v.user : v.user?._id;
    return uid === currentUserId;
  });

  async function castVote(choice: 1 | 2) {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/pre-planning/${poll._id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to cast vote.");
      toast.success(`Voted for Option ${choice}!`);
      onUpdated?.(data.poll);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit vote.");
    } finally {
      setSubmitting(false);
    }
  }

  async function finalizeChoice(finalChoice: 1 | 2) {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/pre-planning/${poll._id}/finalize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ finalChoice }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to finalize poll.");
      toast.success("Gosthi date finalized & group members notified!");
      onUpdated?.(data.poll);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to finalize.");
    } finally {
      setSubmitting(false);
    }
  }

  const pct1 = totalVotes > 0 ? Math.round((votes1.length / totalVotes) * 100) : 0;
  const pct2 = totalVotes > 0 ? Math.round((votes2.length / totalVotes) * 100) : 0;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card to-accent/20">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={poll.status === "OPEN" ? "default" : "secondary"}>
              {poll.status === "OPEN" ? "Open Poll (2 Dates)" : "Finalized"}
            </Badge>
            <Badge variant="outline">
              {MONTH_NAMES[poll.month - 1]} {poll.year}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3.5" />
            {totalVotes} vote{totalVotes === 1 ? "" : "s"}
          </span>
        </div>
        <CardTitle className="mt-1 text-base">{poll.title}</CardTitle>
        {poll.message && <CardDescription>{poll.message}</CardDescription>}
      </CardHeader>

      <CardContent className="space-y-3">
        {[
          { num: 1 as const, opt: poll.optionOne, count: votes1.length, pct: pct1 },
          { num: 2 as const, opt: poll.optionTwo, count: votes2.length, pct: pct2 },
        ].map(({ num, opt, count, pct }) => {
          const isSelected = myVote?.choice === num;
          const isFinal = poll.status === "FINALIZED" && poll.finalChoice === num;
          return (
            <div
              key={num}
              className={`rounded-xl border p-3.5 transition-all ${
                isFinal
                  ? "border-emerald-500 bg-emerald-50/70"
                  : isSelected
                  ? "border-primary bg-primary/5"
                  : "bg-background"
              }`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{opt.label}</span>
                    {isFinal && (
                      <Badge className="bg-emerald-600 text-white text-[10px]">
                        <CheckCircle2 className="size-3" /> Confirmed
                      </Badge>
                    )}
                    {isSelected && (
                      <Badge variant="secondary" className="text-[10px]">
                        Your Vote
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5 text-primary" />
                      {new Date(opt.dateTime).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {(opt.venue || poll.venue) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-primary" />
                        {opt.venue || poll.venue}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold tabular-nums">
                    {count} ({pct}%)
                  </span>
                  {poll.status === "OPEN" && (
                    <Button
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      disabled={submitting}
                      onClick={() => castVote(num)}
                    >
                      {isSelected ? "Voted" : `Vote Date ${num}`}
                    </Button>
                  )}
                  {canFinalize && poll.status === "OPEN" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={submitting}
                      onClick={() => finalizeChoice(num)}
                    >
                      <Lock className="size-3.5" />
                      Confirm
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all ${
                    isFinal ? "bg-emerald-600" : "bg-primary"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
