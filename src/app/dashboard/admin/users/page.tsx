"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, Plus, Search, UserPlus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/constants";
import type { GosthiGroupRef, UserDTO } from "@/types/models";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [groups, setGroups] = useState<GosthiGroupRef[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Create form
  const [ytkId, setYtkId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("SEVAK");
  const [batch, setBatch] = useState("Batch 2024");
  const [city, setCity] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gosthiGroup, setGosthiGroup] = useState("NONE");
  const [defaultPassword, setDefaultPassword] = useState("Password@123");
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [uRes, gRes] = await Promise.all([
        fetch("/api/admin/users", { cache: "no-store" }),
        fetch("/api/admin/groups", { cache: "no-store" }),
      ]);
      if (uRes.ok) {
        const u = await uRes.json();
        setUsers(u.users || []);
      }
      if (gRes.ok) {
        const g = await gRes.json();
        setGroups(g.groups || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.ytkId.toLowerCase().includes(q) ||
        u.mobile.includes(q) ||
        (u.batch || "").toLowerCase().includes(q);
      const matchRole = roleFilter === "ALL" || u.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, search, roleFilter]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ytkId,
          name,
          mobile,
          email,
          role,
          batch,
          city,
          dateOfBirth: dateOfBirth || null,
          gosthiGroup: gosthiGroup === "NONE" ? null : gosthiGroup,
          defaultPassword,
          mustChangePassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create user.");
      toast.success(`User ${data.user.ytkId} created!`);
      setUsers((prev) => [data.user, ...prev]);
      setDialogOpen(false);
      setYtkId("");
      setName("");
      setMobile("");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create user.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(u: UserDTO) {
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers((prev) => prev.map((x) => (x._id === u._id ? data.user : x)));
      toast.success(
        data.user.isActive ? `${u.name} activated` : `${u.name} deactivated`
      );
    }
  }

  async function handleResetDefaultPassword(u: UserDTO) {
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetPassword: "Password@123" }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers((prev) => prev.map((x) => (x._id === u._id ? data.user : x)));
      toast.success(
        `Password reset to Password@123 for ${u.ytkId}. First-time password setup enabled.`
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users &amp; Roles Management</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Provision YTK IDs with default passwords (requiring First-Time Password setup on login).
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button>
                <UserPlus className="size-4" /> Add Member
              </Button>
            }
          />
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New YTK Account</DialogTitle>
              <DialogDescription>
                Assign YTK ID, role, batch, and default login password.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>YTK ID *</Label>
                  <Input
                    value={ytkId}
                    onChange={(e) => setYtkId(e.target.value)}
                    placeholder="e.g. YTK-109"
                    className="uppercase"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Full Name *</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Mobile Number (+91) *</Label>
                  <Input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Role *</Label>
                  <Select value={role} onValueChange={(v) => v && setRole(v as UserRole)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {USER_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Gosthi Group</Label>
                  <Select
                    value={gosthiGroup}
                    onValueChange={(v) => v && setGosthiGroup(v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Unassigned</SelectItem>
                      {groups.map((g) => (
                        <SelectItem key={g._id} value={g._id}>
                          {g.name} ({g.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Batch</Label>
                  <Input value={batch} onChange={(e) => setBatch(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>City</Label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Birth Date</Label>
                  <Input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Default Initial Password *</Label>
                <Input
                  value={defaultPassword}
                  onChange={(e) => setDefaultPassword(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border p-3">
                <Label htmlFor="firstLoginSwitch" className="text-xs">
                  Require Generate Password on First Login
                </Label>
                <Switch
                  id="firstLoginSwitch"
                  checked={mustChangePassword}
                  onCheckedChange={setMustChangePassword}
                />
              </div>

              <DialogFooter>
                <Button type="submit" disabled={submitting}>
                  <Plus className="size-4" />
                  {submitting ? "Creating..." : "Create Account"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by YTK ID, Name, Mobile, or Batch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={roleFilter} onValueChange={(v) => v && setRoleFilter(v)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Roles</SelectItem>
            {USER_ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_LABELS[r]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>YTK ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Gosthi Group</TableHead>
                <TableHead>Batch / City</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No matching users found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((u) => (
                  <TableRow key={u._id}>
                    <TableCell className="font-mono text-xs font-semibold">{u.ytkId}</TableCell>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{ROLE_LABELS[u.role]}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {u.gosthiGroup && typeof u.gosthiGroup === "object"
                        ? u.gosthiGroup.name
                        : "—"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {[u.batch, u.city].filter(Boolean).join(" • ") || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{u.mobile}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={u.isActive ? "default" : "destructive"}>
                          {u.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {u.mustChangePassword && (
                          <Badge variant="outline" className="text-[10px]">
                            1st Login
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => handleResetDefaultPassword(u)}
                          title="Reset password to Password@123"
                        >
                          <KeyRound className="size-3" /> Reset Pass
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => handleToggleActive(u)}
                        >
                          {u.isActive ? "Disable" : "Enable"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
