"use client";

import { useCallback, useEffect, useState } from "react";
import { BookOpen, Calendar, ImagePlus, Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

interface PrasangItem {
  _id: string;
  title: string;
  incidentDate: string;
  category: string;
  place?: string;
  content: string;
  mediaUrl?: string;
  visibility: "GROUP" | "BATCH" | "ALL" | "PRIVATE";
  author: { _id: string; name: string; ytkId: string; role: string; photo?: { url?: string } };
  gosthiGroup?: { name: string; code: string } | null;
}

export default function PrasangLekhanPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [scope, setScope] = useState<"feed" | "mine">("feed");
  const [items, setItems] = useState<PrasangItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Create form
  const [title, setTitle] = useState("");
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState("Inspiration");
  const [place, setPlace] = useState("");
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<"GROUP" | "BATCH" | "ALL" | "PRIVATE">("GROUP");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaPublicId, setMediaPublicId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async (selectedScope: "feed" | "mine") => {
    try {
      const [meRes, listRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch(`/api/prasang?scope=${selectedScope}`, { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (listRes.ok) {
        const data = await listRes.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(scope);
  }, [loadData, scope]);

  async function handleMediaUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "prasang-media");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      setMediaUrl(data.url);
      setMediaPublicId(data.publicId);
      toast.success("Image attached!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/prasang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          incidentDate,
          category,
          place,
          content,
          visibility,
          mediaUrl,
          mediaPublicId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save Prasang.");
      toast.success("Prasang Lekhan saved!");
      setItems((prev) => [data.item, ...prev]);
      setTitle("");
      setPlace("");
      setContent("");
      setMediaUrl("");
      setMediaPublicId("");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/prasang/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item._id !== id));
      toast.success("Prasang deleted.");
    } else {
      toast.error("Failed to delete entry.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="size-6 text-primary" /> Prasang Lekhan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Document and share inspiring incidents from Seva, Satsang, and Gosthi.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger
            render={
              <Button>
                <Plus className="size-4" /> Write Prasang
              </Button>
            }
          />
          <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Write Prasang Lekhan</DialogTitle>
              <DialogDescription>
                Share an inspiring real-life Prasang for yourself, your Gosthi group, or batch.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="prTitle">Title *</Label>
                <Input
                  id="prTitle"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Seva with a Smile"
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prDate">Incident Date *</Label>
                  <Input
                    id="prDate"
                    type="date"
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={(v) => v && setCategory(v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Inspiration">Inspiration</SelectItem>
                      <SelectItem value="Seva">Seva</SelectItem>
                      <SelectItem value="Satsang">Satsang</SelectItem>
                      <SelectItem value="Gosthi">Gosthi</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prPlace">Place</Label>
                  <Input
                    id="prPlace"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="City / Mandir / Venue"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Visibility</Label>
                  <Select
                    value={visibility}
                    onValueChange={(v) =>
                      v && setVisibility(v as "GROUP" | "BATCH" | "ALL" | "PRIVATE")
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GROUP">My Gosthi Group</SelectItem>
                      <SelectItem value="BATCH">My Batch</SelectItem>
                      <SelectItem value="ALL">All YTK Members</SelectItem>
                      <SelectItem value="PRIVATE">Private (Only Me)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prContent">Prasang Description *</Label>
                <Textarea
                  id="prContent"
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write the full Prasang and what touched your heart..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Optional Image (Cloudinary)</Label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-accent">
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ImagePlus className="size-4 text-primary" />
                    )}
                    <span>{uploading ? "Uploading..." : "Attach Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleMediaUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                  {mediaUrl && (
                    <Badge variant="secondary" className="text-[11px]">
                      Photo attached
                    </Badge>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button type="submit" disabled={submitting || uploading}>
                  {submitting ? "Publishing..." : "Save Prasang"}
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
          <TabsTrigger value="mine">My Prasangs</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No Prasang Lekhan entries yet. Click &ldquo;Write Prasang&rdquo; to share your first inspiring story.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => {
            const canDelete =
              user && (item.author?._id === user._id || user.role === "ADMIN");
            return (
              <Card key={item._id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarImage src={item.author?.photo?.url || undefined} />
                        <AvatarFallback>
                          {(item.author?.name || "U").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-base">{item.title}</CardTitle>
                        <CardDescription className="text-xs">
                          By {item.author?.name} ({item.author?.ytkId})
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary">{item.category}</Badge>
                      <Badge variant="outline">{item.visibility}</Badge>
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
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {item.content}
                  </p>
                  {item.mediaUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.mediaUrl}
                      alt={item.title}
                      className="max-h-72 rounded-xl border object-cover"
                    />
                  )}
                  <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" />
                      {new Date(item.incidentDate).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                      })}
                    </span>
                    {item.place && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" />
                        {item.place}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
