"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Save,
  Trash2,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTH_NAMES, ROLE_LABELS, type UserRole } from "@/lib/constants";
import type { AhevalDTO, UserDTO } from "@/types/models";
import { toast } from "sonner";

interface GroupMemberRow {
  _id: string;
  ytkId: string;
  name: string;
  role: UserRole;
  status: "PRESENT" | "ABSENT" | "EXCUSED";
  remarks: string;
}

export default function AhevalPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [ahevals, setAhevals] = useState<AhevalDTO[]>([]);
  const [attendance, setAttendance] = useState<GroupMemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form state
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [gosthiDate, setGosthiDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("19:30");
  const [endTime, setEndTime] = useState("21:00");
  const [venue, setVenue] = useState("");
  const [hostName, setHostName] = useState("");
  const [topicsCovered, setTopicsCovered] = useState("");
  const [keyTakeaways, setKeyTakeaways] = useState("");
  const [specialHighlights, setSpecialHighlights] = useState("");
  const [prasangShared, setPrasangShared] = useState("");
  const [nextPlannedDate, setNextPlannedDate] = useState("");
  const [groupPhoto, setGroupPhoto] = useState<{ url: string; publicId: string }>({
    url: "",
    publicId: "",
  });
  const [customFields, setCustomFields] = useState<Array<{ label: string; value: string }>>([]);

  const loadData = useCallback(async () => {
    try {
      const [meRes, ahRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/aheval", { cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }
      if (ahRes.ok) {
        const data = await ahRes.json();
        setAhevals(data.ahevals || []);
        const members = (data.groupMembers || []) as Array<{
          _id: string;
          ytkId: string;
          name: string;
          role: UserRole;
        }>;
        setAttendance(
          members.map((m) => ({
            _id: m._id,
            ytkId: m.ytkId,
            name: m.name,
            role: m.role,
            status: "PRESENT",
            remarks: "",
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "aheval-photo");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      setGroupPhoto({ url: data.url, publicId: data.publicId });
      toast.success("Gosthi group photo uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmitAheval(e: React.FormEvent) {
    e.preventDefault();
    if (attendance.length === 0) {
      toast.error("No group members available for attendance.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/aheval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          year,
          gosthiDate,
          startTime,
          endTime,
          venue,
          hostName,
          attendance: attendance.map((a) => ({
            user: a._id,
            ytkId: a.ytkId,
            name: a.name,
            role: a.role,
            status: a.status,
            remarks: a.remarks,
          })),
          topicsCovered,
          keyTakeaways,
          specialHighlights,
          prasangShared,
          nextPlannedDate: nextPlannedDate || null,
          groupPhoto,
          customFields: customFields.filter((f) => f.label.trim()),
          status: "SUBMITTED",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit Aheval.");
      toast.success("Aheval & Attendance submitted successfully!");
      setAhevals((prev) => {
        const filtered = prev.filter((item) => item._id !== data.aheval._id);
        return [data.aheval, ...filtered];
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  const isSanchalak = user.role === "SANCHALAK";
  const presentCount = attendance.filter((a) => a.status === "PRESENT").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ClipboardCheck className="size-6 text-primary" /> Aheval &amp; Gosthi Attendance
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {isSanchalak
            ? "Mark monthly Gosthi attendance for your group and submit the post-Gosthi Aheval report."
            : "Review submitted monthly Ahevals and attendance across all Gosthi groups."}
        </p>
      </div>

      <Tabs defaultValue={isSanchalak ? "submit" : "history"} className="space-y-4">
        <TabsList>
          {isSanchalak && <TabsTrigger value="submit">Fill Aheval &amp; Attendance</TabsTrigger>}
          <TabsTrigger value="history">
            Submitted Ahevals ({ahevals.length})
          </TabsTrigger>
        </TabsList>

        {isSanchalak && (
          <TabsContent value="submit">
            <form onSubmit={handleSubmitAheval} className="space-y-6">
              {/* Attendance Card */}
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="size-5 text-primary" /> Group Attendance
                      </CardTitle>
                      <CardDescription>
                        Mark attendance for each member of your Gosthi group
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">
                      Present: {presentCount} / {attendance.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {attendance.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No members assigned to your Gosthi Group yet.
                    </p>
                  ) : (
                    attendance.map((member, idx) => (
                      <div
                        key={member._id}
                        className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{member.name}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {ROLE_LABELS[member.role]}
                            </Badge>
                            <span className="font-mono text-xs text-muted-foreground">
                              {member.ytkId}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {(["PRESENT", "ABSENT", "EXCUSED"] as const).map((status) => (
                            <Button
                              key={status}
                              type="button"
                              size="xs"
                              variant={member.status === status ? "default" : "outline"}
                              onClick={() =>
                                setAttendance((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, status } : row
                                  )
                                )
                              }
                            >
                              {status}
                            </Button>
                          ))}
                          <Input
                            placeholder="Remarks"
                            value={member.remarks}
                            onChange={(e) =>
                              setAttendance((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, remarks: e.target.value } : row
                                )
                              )
                            }
                            className="h-7 w-36 text-xs"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Reporting Form Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Aheval Reporting Form</CardTitle>
                  <CardDescription>
                    Standard monthly Gosthi report. Extra custom fields can also be added anytime.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-3">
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
                          {MONTH_NAMES.map((m, i) => (
                            <SelectItem key={m} value={String(i + 1)}>
                              {m}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahYear">Year</Label>
                      <Input
                        id="ahYear"
                        type="number"
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahDate">Actual Gosthi Date *</Label>
                      <Input
                        id="ahDate"
                        type="date"
                        value={gosthiDate}
                        onChange={(e) => setGosthiDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="ahStart">Start Time</Label>
                      <Input
                        id="ahStart"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahEnd">End Time</Label>
                      <Input
                        id="ahEnd"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahVenue">Venue *</Label>
                      <Input
                        id="ahVenue"
                        placeholder="Center / Residence"
                        value={venue}
                        onChange={(e) => setVenue(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahHost">Host / Yajman Name</Label>
                      <Input
                        id="ahHost"
                        value={hostName}
                        onChange={(e) => setHostName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ahTopics">Topics Covered &amp; Discussion Summary *</Label>
                    <Textarea
                      id="ahTopics"
                      rows={3}
                      value={topicsCovered}
                      onChange={(e) => setTopicsCovered(e.target.value)}
                      placeholder="Summarize the Vachanamrut / Booklet / Prasang discussions..."
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ahTakeaways">Key Takeaways / Resolutions</Label>
                      <Textarea
                        id="ahTakeaways"
                        rows={2}
                        value={keyTakeaways}
                        onChange={(e) => setKeyTakeaways(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahPrasang">Prasang / Gun Shared During Gosthi</Label>
                      <Textarea
                        id="ahPrasang"
                        rows={2}
                        value={prasangShared}
                        onChange={(e) => setPrasangShared(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="ahHighlights">Special Highlights / Feedback</Label>
                      <Input
                        id="ahHighlights"
                        value={specialHighlights}
                        onChange={(e) => setSpecialHighlights(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ahNext">Tentative Next Gosthi Date</Label>
                      <Input
                        id="ahNext"
                        type="date"
                        value={nextPlannedDate}
                        onChange={(e) => setNextPlannedDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Optional Group Photo */}
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-accent">
                      {uploadingPhoto ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Camera className="size-4 text-primary" />
                      )}
                      <span>{uploadingPhoto ? "Uploading..." : "Attach Gosthi Group Photo"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                        disabled={uploadingPhoto}
                      />
                    </label>
                    {groupPhoto.url && (
                      <Badge className="bg-emerald-600 text-white">
                        <CheckCircle2 className="size-3" /> Photo Attached
                      </Badge>
                    )}
                  </div>

                  {/* Extensible Custom Fields */}
                  <div className="space-y-2 rounded-xl border p-3.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        Additional Custom Report Fields (Optional)
                      </Label>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() =>
                          setCustomFields((prev) => [...prev, { label: "", value: "" }])
                        }
                      >
                        <Plus className="size-3" /> Add Field
                      </Button>
                    </div>
                    {customFields.map((cf, idx) => (
                      <div key={idx} className="flex gap-2">
                        <Input
                          placeholder="Field Label"
                          value={cf.label}
                          onChange={(e) =>
                            setCustomFields((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, label: e.target.value } : r
                              )
                            )
                          }
                        />
                        <Input
                          placeholder="Response / Value"
                          value={cf.value}
                          onChange={(e) =>
                            setCustomFields((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, value: e.target.value } : r
                              )
                            )
                          }
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setCustomFields((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  <Button type="submit" disabled={submitting || uploadingPhoto} className="w-full sm:w-auto">
                    <Save className="size-4" />
                    {submitting ? "Submitting Aheval..." : "Submit Monthly Aheval"}
                  </Button>
                </CardContent>
              </Card>
            </form>
          </TabsContent>
        )}

        <TabsContent value="history">
          {ahevals.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No Aheval reports submitted yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {ahevals.map((ah) => {
                const pct =
                  ah.totalMembers > 0
                    ? Math.round((ah.presentCount / ah.totalMembers) * 100)
                    : 0;
                return (
                  <Card key={ah._id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <Badge>
                              {MONTH_NAMES[ah.month - 1]} {ah.year}
                            </Badge>
                            {ah.gosthiGroup && (
                              <Badge variant="outline">{ah.gosthiGroup.name}</Badge>
                            )}
                          </div>
                          <CardTitle className="text-lg">
                            Gosthi Held on{" "}
                            {new Date(ah.gosthiDate).toLocaleDateString("en-IN", {
                              dateStyle: "full",
                            })}
                          </CardTitle>
                          <CardDescription>
                            Venue: {ah.venue}
                            {ah.submittedBy ? ` • Submitted by ${ah.submittedBy.name}` : ""}
                          </CardDescription>
                        </div>

                        <div className="flex flex-wrap gap-1.5 text-xs">
                          <Badge className="bg-emerald-600 text-white">
                            Present: {ah.presentCount}/{ah.totalMembers} ({pct}%)
                          </Badge>
                          <Badge variant="outline">Absent: {ah.absentCount}</Badge>
                          <Badge variant="outline">Excused: {ah.excusedCount}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div>
                        <p className="font-semibold text-xs text-muted-foreground uppercase">
                          Topics Covered
                        </p>
                        <p className="mt-1 whitespace-pre-line">{ah.topicsCovered}</p>
                      </div>
                      {ah.keyTakeaways && (
                        <div>
                          <p className="font-semibold text-xs text-muted-foreground uppercase">
                            Key Takeaways
                          </p>
                          <p className="mt-1 whitespace-pre-line">{ah.keyTakeaways}</p>
                        </div>
                      )}
                      {ah.groupPhoto?.url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={ah.groupPhoto.url}
                          alt="Gosthi Group Photo"
                          className="max-h-60 rounded-xl border object-cover"
                        />
                      )}
                      <div className="flex flex-wrap gap-1.5 pt-2">
                        {ah.attendance.map((entry) => (
                          <Badge
                            key={entry.ytkId}
                            variant={entry.status === "PRESENT" ? "secondary" : "outline"}
                            className="text-[11px]"
                          >
                            {entry.name}: {entry.status}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
