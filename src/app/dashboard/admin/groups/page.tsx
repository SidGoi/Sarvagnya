"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, UsersRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserDTO } from "@/types/models";
import { toast } from "sonner";

interface GroupItem {
  _id: string;
  name: string;
  code: string;
  city: string;
  zone?: string;
  description?: string;
  sanchalak?: { _id: string; name: string; ytkId: string } | null;
  sahSanchalaks: { _id: string; name: string; ytkId: string }[];
  sevaks: { _id: string; name: string; ytkId: string }[];
  memberCount: number;
}

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [zone, setZone] = useState("");
  const [description, setDescription] = useState("");
  const [sanchalakId, setSanchalakId] = useState("NONE");
  const [sahIds, setSahIds] = useState<string[]>([]);
  const [sevakIds, setSevakIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [gRes, uRes] = await Promise.all([
        fetch("/api/admin/groups", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);
      if (gRes.ok) {
        const g = await gRes.json();
        setGroups(g.groups || []);
      }
      if (uRes.ok) {
        const u = await uRes.json();
        setUsers((u.users || []).filter((x: UserDTO) => x.role !== "ADMIN" && x.isActive));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreateDialog() {
    setEditingId(null);
    setName("");
    setCode("");
    setCity("");
    setZone("");
    setDescription("");
    setSanchalakId("NONE");
    setSahIds([]);
    setSevakIds([]);
    setDialogOpen(true);
  }

  function openEditDialog(g: GroupItem) {
    setEditingId(g._id);
    setName(g.name);
    setCode(g.code);
    setCity(g.city);
    setZone(g.zone || "");
    setDescription(g.description || "");
    setSanchalakId(g.sanchalak?._id || "NONE");
    setSahIds(g.sahSanchalaks.map((s) => s._id));
    setSevakIds(g.sevaks.map((s) => s._id));
    setDialogOpen(true);
  }

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (sahIds.length < 1) {
      toast.error("Please select at least 1 Sah Sanchalak for this Gosthi Group.");
      return;
    }

    setSubmitting(true);
    try {
      const url = editingId ? `/api/admin/groups/${editingId}` : "/api/admin/groups";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          code,
          city,
          zone,
          description,
          sanchalakId: sanchalakId === "NONE" ? null : sanchalakId,
          sahSanchalakIds: sahIds,
          sevakIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save Gosthi Group.");

      toast.success(editingId ? "Gosthi Group updated!" : "Gosthi Group created!");
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save group.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <UsersRound className="size-6 text-primary" /> Gosthi Groups
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Each Gosthi Group has 1 Sanchalak, at least 1 Sah Sanchalak, and its Sevaks.
          </p>
        </div>

        <Button onClick={openCreateDialog}>
          <Plus className="size-4" /> Create Gosthi Group
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Gosthi Group" : "Create Gosthi Group"}
            </DialogTitle>
            <DialogDescription>
              Assign 1 Sanchalak, minimum 1 Sah Sanchalak, and Sevak members.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Group Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Group Code *</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  disabled={Boolean(editingId)}
                  className="uppercase"
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Zone / Area</Label>
                <Input value={zone} onChange={(e) => setZone(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Sanchalak (1 Leader per Group)</Label>
              <Select value={sanchalakId} onValueChange={(v) => v && setSanchalakId(v)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Unassigned</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.name} ({u.ytkId})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 rounded-xl border p-3">
              <Label className="text-xs font-semibold">
                Sah Sanchalaks (Select at least 1) *
              </Label>
              <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                {users
                  .filter((u) => u._id !== sanchalakId)
                  .map((u) => (
                    <label
                      key={u._id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={sahIds.includes(u._id)}
                        onCheckedChange={() => toggleId(sahIds, u._id, setSahIds)}
                      />
                      <span className="truncate">
                        {u.name} ({u.ytkId})
                      </span>
                    </label>
                  ))}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border p-3">
              <Label className="text-xs font-semibold">Sevaks in Group</Label>
              <div className="grid max-h-44 gap-2 overflow-y-auto sm:grid-cols-2">
                {users
                  .filter((u) => u._id !== sanchalakId && !sahIds.includes(u._id))
                  .map((u) => (
                    <label
                      key={u._id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <Checkbox
                        checked={sevakIds.includes(u._id)}
                        onCheckedChange={() => toggleId(sevakIds, u._id, setSevakIds)}
                      />
                      <span className="truncate">
                        {u.name} ({u.ytkId})
                      </span>
                    </label>
                  ))}
              </div>
            </div>

            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Save Group"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      ) : groups.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No Gosthi Groups created yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {groups.map((g) => (
            <Card key={g._id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="font-mono">
                        {g.code}
                      </Badge>
                      <Badge variant="secondary">{g.memberCount} Members</Badge>
                    </div>
                    <CardTitle className="text-lg">{g.name}</CardTitle>
                    <CardDescription>
                      {g.city}
                      {g.zone ? ` • ${g.zone}` : ""}
                    </CardDescription>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openEditDialog(g)}>
                    <Edit3 className="size-3.5" /> Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <span className="font-semibold text-muted-foreground">Sanchalak: </span>
                  {g.sanchalak ? (
                    <Badge>{g.sanchalak.name} ({g.sanchalak.ytkId})</Badge>
                  ) : (
                    <span className="text-destructive font-medium">Unassigned</span>
                  )}
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">
                    Sah Sanchalaks ({g.sahSanchalaks.length}):{" "}
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {g.sahSanchalaks.map((s) => (
                      <Badge key={s._id} variant="secondary">
                        {s.name}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-semibold text-muted-foreground">
                    Sevaks ({g.sevaks.length}):{" "}
                  </span>
                  <span className="text-foreground">
                    {g.sevaks.map((s) => s.name).join(", ") || "No Sevaks assigned yet"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
