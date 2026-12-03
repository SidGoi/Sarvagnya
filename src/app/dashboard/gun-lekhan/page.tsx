"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Calendar, Plus, Sparkles, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserDTO } from "@/types/models";
import { toast } from "sonner";

const SUGGESTED_VIRTUES = [
  "Humility (Dasbhav)",
  "Seva Bhav",
  "Punctuality",
  "Suhradbhav",
  "Team Spirit",
  "Calmness",
  "Selflessness",
  "Simplicity",
];

interface GunItem {
  _id: string;
  subjectName: string;
  virtues: string[];
  observationDate: string;
  description: string;
  visibility: "GROUP" | "ALL" | "PRIVATE";
  author: { _id: string; name: string; ytkId: string };
  subjectUser?: { _id: string; name: string; ytkId: string } | null;
}

interface MateOption {
  _id: string;
  name: string;
  ytkId: string;
}

export default function GunLekhanPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [scope, setScope] = useState<"feed" | "mine">("feed");
  const [items, setItems] = useState<GunItem[]>([]);
  const [mates, setMates] = useState<MateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [subjectUserId, setSubjectUserId] = useState<string>("CUSTOM");
  const [subjectName, setSubjectName] = useState("");
  const [selectedVirtues, setSelectedVirtues] = useState<string[]>(["Seva Bhav"]);
  const [customVirtue, setCustomVirtue] = useState("");
  const [observationDate, setObservationDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"GROUP" | "ALL" | "PRIVATE">("GROUP");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async (selectedScope: "feed" | "mine") => {
    try {
      const [meRes, gunRes, matesRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch(`/api/gun-lekhan?scope=${selectedScope}`, { cache: "no-store" }),
        fetch("/api/directory/gosthi-mates", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (gunRes.ok) {
        const g = await gunRes.json();
        setItems(g.items || []);
      }
      if (matesRes.ok) {
        const m = await matesRes.json();
        setMates(m.members || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(scope);
  }, [loadData, scope]);

  function toggleVirtue(v: string) {
    setSelectedVirtues((prev) =>
      prev.includes(v) ? prev.filter((item) => item !== v) : [...prev, v]
    );
  }

  function addCustomVirtue() {
    const trimmed = customVirtue.trim();
    if (!trimmed) return;
    if (!selectedVirtues.includes(trimmed)) {
      setSelectedVirtues((prev) => [...prev, trimmed]);
    }
    setCustomVirtue("");
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (selectedVirtues.length === 0) {
      toast.error("Please select or add at least one Gun (virtue).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/gun-lekhan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectUser: subjectUserId === "CUSTOM" ? null : subjectUserId,
          subjectName,
          virtues: selectedVirtues,
          observationDate,
          description,
          visibility,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save Gun Lekhan.");
      toast.success("Gun Lekhan recorded!");
      setItems((prev) => [data.item, ...prev]);
      setSubjectUserId("CUSTOM");
      setSubjectName("");
      setDescription("");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/gun-lekhan/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item._id !== id));
      toast.success("Gun Lekhan deleted.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Award className="size-6 text-primary" /> Gun Lekhan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Observe and record the noble virtues (Guns) in fellow Sevaks and elders.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button>
                <Plus className="size-4" /> Write Gun Lekhan
              </Button>
            }
          />
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record Gun Lekhan</DialogTitle>
              <DialogDescription>
                Highlight a virtue you observed in a Gosthi mate or anyone in Satsang.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              {mates.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Select Gosthi Mate (or Custom Name)</Label>
                  <Select
                    value={subjectUserId}
                    onValueChange={(val) => {
                      if (!val) return;
                      setSubjectUserId(val);
                      const found = mates.find((m) => m._id === val);
                      if (found) setSubjectName(found.name);
                      else if (val === "CUSTOM") setSubjectName("");
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CUSTOM">Enter Custom Name</SelectItem>
                      {mates.map((m) => (
                        <SelectItem key={m._id} value={m._id}>
                          {m.name} ({m.ytkId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="glSubject">Person&apos;s Name *</Label>
                  <Input
                    id="glSubject"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="Whose Gun did you observe?"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="glDate">Observation Date *</Label>
                  <Input
                    id="glDate"
                    type="date"
                    value={observationDate}
                    onChange={(e) => setObservationDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Observed Virtues (Guns)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_VIRTUES.map((v) => {
                    const active = selectedVirtues.includes(v);
                    return (
                      <Badge
                        key={v}
                        variant={active ? "default" : "outline"}
                        className="cursor-pointer px-2.5 py-1"
                        onClick={() => toggleVirtue(v)}
                      >
                        {v}
                      </Badge>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <Input
                    value={customVirtue}
                    onChange={(e) => setCustomVirtue(e.target.value)}
                    placeholder="Add custom virtue..."
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addCustomVirtue}>
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Visibility</Label>
                <Select
                  value={visibility}
                  onValueChange={(v) => v && setVisibility(v as "GROUP" | "ALL" | "PRIVATE")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GROUP">My Gosthi Group</SelectItem>
                    <SelectItem value="ALL">All YTK Members</SelectItem>
                    <SelectItem value="PRIVATE">Private Reflection</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="glDesc">Observation Notes *</Label>
                <Textarea
                  id="glDesc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the moment or quality you admired..."
                  required
                />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Save Gun Lekhan"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs
        value={scope}
        onValueChange={(v) => {
          setLoading(true);
          setScope(v as "feed" | "mine");
        }}
      >
        <TabsList>
          <TabsTrigger value="feed">Shared Feed</TabsTrigger>
          <TabsTrigger value="mine">My Entries</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No Gun Lekhan entries yet. Celebrate a fellow Sevak&apos;s virtue today!
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => {
            const canDelete =
              user && (item.author?._id === user._id || user.role === "ADMIN");
            return (
              <Card key={item._id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-1.5">
                        <Sparkles className="size-4 text-primary" />
                        {item.subjectName}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Noted by {item.author?.name} ({item.author?.ytkId})
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className="text-[10px]">
                        {item.visibility}
                      </Badge>
                      {canDelete && (
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => handleDelete(item._id)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.virtues.map((v) => (
                      <Badge key={v} variant="secondary">
                        {v}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-foreground/90 whitespace-pre-line">
                    {item.description}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="size-3.5" />
                    {new Date(item.observationDate).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
