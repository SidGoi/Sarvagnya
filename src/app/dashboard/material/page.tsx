"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Box,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { MONTH_NAMES } from "@/lib/constants";
import type { MonthlyGosthiDTO, UserDTO } from "@/types/models";
import { toast } from "sonner";

export default function MeetingMaterialPage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [materials, setMaterials] = useState<MonthlyGosthiDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  // Admin Create Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState("");
  const [description, setDescription] = useState("");
  const [columns, setColumns] = useState<string[]>([
    "Session Segment",
    "Duration",
    "Facilitator",
    "Key Discussion Points",
  ]);
  const [rows, setRows] = useState<Array<{ cells: string[] }>>([
    { cells: ["Prarthna & Dhoon", "10 mins", "All Members", "Collective start"] },
  ]);
  const [links, setLinks] = useState<
    Array<{ title: string; kind: "PDF" | "BOX" | "LINK"; url: string; publicId?: string; fileSizeLabel?: string }>
  >([]);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkKind, setNewLinkKind] = useState<"PDF" | "BOX" | "LINK">("BOX");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (meRes.ok) {
        const me = await meRes.json();
        setUser(me.user);
      }

      const matRes = await fetch("/api/materials", { cache: "no-store" });
      if (matRes.status === 403) {
        setForbidden(true);
        return;
      }
      if (matRes.ok) {
        const data = await matRes.json();
        setMaterials(data.materials || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function addTableRow() {
    setRows((prev) => [...prev, { cells: columns.map(() => "") }]);
  }

  function updateCell(rowIdx: number, colIdx: number, value: string) {
    setRows((prev) =>
      prev.map((r, ri) =>
        ri === rowIdx
          ? { cells: r.cells.map((c, ci) => (ci === colIdx ? value : c)) }
          : r
      )
    );
  }

  function addColumn() {
    const colName = `Column ${columns.length + 1}`;
    setColumns((prev) => [...prev, colName]);
    setRows((prev) => prev.map((r) => ({ cells: [...r.cells, ""] })));
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "material-pdf");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");

      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setLinks((prev) => [
        ...prev,
        {
          title: file.name.replace(/\.[^.]+$/, ""),
          kind: "PDF",
          url: data.url,
          publicId: data.publicId,
          fileSizeLabel: `${sizeMb} MB PDF`,
        },
      ]);
      toast.success("PDF uploaded to Cloudinary!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "PDF upload failed.");
    } finally {
      setUploadingPdf(false);
      e.target.value = "";
    }
  }

  function addExternalLink() {
    if (!newLinkTitle.trim() || !newLinkUrl.trim()) {
      toast.error("Please provide both title and URL.");
      return;
    }
    setLinks((prev) => [
      ...prev,
      {
        title: newLinkTitle.trim(),
        kind: newLinkKind,
        url: newLinkUrl.trim(),
        fileSizeLabel: newLinkKind === "BOX" ? "Box Link" : "Download Link",
      },
    ]);
    setNewLinkTitle("");
    setNewLinkUrl("");
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          year,
          title,
          theme,
          description,
          materialTable: { columns, rows },
          materialLinks: links,
          isPublished: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish material.");
      toast.success("Monthly Gosthi material created & Sanchalaks notified!");
      setMaterials((prev) => [data.material, ...prev]);
      setDialogOpen(false);
      setTitle("");
      setTheme("");
      setDescription("");
      setLinks([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save material.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMaterial(id: string) {
    const res = await fetch(`/api/materials/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMaterials((prev) => prev.filter((m) => m._id !== id));
      toast.success("Material deleted.");
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  if (forbidden) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Restricted to Sanchalaks Only</AlertTitle>
        <AlertDescription>
          Monthly Gosthi Meeting Materials are exclusively accessible by Sanchalaks and Admins.
        </AlertDescription>
      </Alert>
    );
  }

  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="size-6 text-primary" /> Monthly Meeting Material
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin
              ? "Create and upload monthly Gosthi tables, PDF files, and Box links for Sanchalaks."
              : "Exclusive Sanchalak guide with structured agenda tables and PDF / Box download links."}
          </p>
        </div>

        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger
              render={
                <Button>
                  <Plus className="size-4" /> Create Monthly Material
                </Button>
              }
            />
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Monthly Gosthi Material</DialogTitle>
                <DialogDescription>
                  Build the structured material table and attach PDF uploads or Box download links.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateMaterial} className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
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
                    <Label htmlFor="matYear">Year</Label>
                    <Input
                      id="matYear"
                      type="number"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="matTitle">Gosthi Title *</Label>
                    <Input
                      id="matTitle"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Monthly Gosthi — Ekta"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="matTheme">Theme</Label>
                    <Input
                      id="matTheme"
                      value={theme}
                      onChange={(e) => setTheme(e.target.value)}
                      placeholder="Monthly focus theme"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="matDesc">Instructions for Sanchalaks</Label>
                    <Textarea
                      id="matDesc"
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>

                {/* Dynamic Material Table Builder */}
                <div className="space-y-2 rounded-xl border p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-sm font-semibold">Material Table</Label>
                    <div className="flex gap-2">
                      <Button type="button" size="xs" variant="outline" onClick={addColumn}>
                        + Column
                      </Button>
                      <Button type="button" size="xs" variant="outline" onClick={addTableRow}>
                        + Row
                      </Button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr>
                          {columns.map((col, ci) => (
                            <th key={ci} className="p-1">
                              <Input
                                value={col}
                                onChange={(e) =>
                                  setColumns((prev) =>
                                    prev.map((c, idx) => (idx === ci ? e.target.value : c))
                                  )
                                }
                                className="h-7 text-xs font-semibold"
                              />
                            </th>
                          ))}
                          <th className="w-8" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, ri) => (
                          <tr key={ri}>
                            {columns.map((_, ci) => (
                              <td key={ci} className="p-1">
                                <Input
                                  value={row.cells[ci] || ""}
                                  onChange={(e) => updateCell(ri, ci, e.target.value)}
                                  className="h-7 text-xs"
                                />
                              </td>
                            ))}
                            <td className="p-1">
                              <Button
                                type="button"
                                size="icon-xs"
                                variant="ghost"
                                onClick={() =>
                                  setRows((prev) => prev.filter((_, idx) => idx !== ri))
                                }
                              >
                                <Trash2 className="size-3.5 text-destructive" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PDF Upload & Box Links */}
                <div className="space-y-3 rounded-xl border p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-sm font-semibold">
                      Download Links (PDF Upload or Box Link)
                    </Label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent">
                      {uploadingPdf ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Upload className="size-3.5 text-primary" />
                      )}
                      <span>{uploadingPdf ? "Uploading PDF..." : "Upload PDF to Cloudinary"}</span>
                      <input
                        type="file"
                        accept="application/pdf,image/*"
                        onChange={handlePdfUpload}
                        className="hidden"
                        disabled={uploadingPdf}
                      />
                    </label>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-4">
                    <Input
                      placeholder="Document Title"
                      value={newLinkTitle}
                      onChange={(e) => setNewLinkTitle(e.target.value)}
                    />
                    <Select
                      value={newLinkKind}
                      onValueChange={(v) => v && setNewLinkKind(v as "PDF" | "BOX" | "LINK")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BOX">Box Link</SelectItem>
                        <SelectItem value="PDF">PDF URL</SelectItem>
                        <SelectItem value="LINK">Other Link</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="https://app.box.com/..."
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={addExternalLink}>
                      Add Link
                    </Button>
                  </div>

                  {links.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {links.map((lk, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-1.5 text-xs"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Badge variant="outline">{lk.kind}</Badge>
                            <span className="font-medium truncate">{lk.title}</span>
                          </span>
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            onClick={() =>
                              setLinks((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button type="submit" disabled={submitting || uploadingPdf}>
                    {submitting ? "Publishing..." : "Publish Material"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {materials.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No monthly meeting materials published yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {materials.map((mat) => (
            <Card key={mat._id} className="overflow-hidden">
              <CardHeader className="bg-muted/30 border-b">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge>
                        {MONTH_NAMES[mat.month - 1]} {mat.year}
                      </Badge>
                      <Badge variant="outline">Sanchalak Only</Badge>
                    </div>
                    <CardTitle className="text-xl">{mat.title}</CardTitle>
                    {mat.theme && (
                      <CardDescription className="mt-1 font-medium text-foreground/80">
                        Theme: {mat.theme}
                      </CardDescription>
                    )}
                  </div>
                  {isAdmin && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => handleDeleteMaterial(mat._id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  )}
                </div>
                {mat.description && (
                  <p className="mt-2 text-sm text-muted-foreground">{mat.description}</p>
                )}
              </CardHeader>

              <CardContent className="space-y-6 pt-5">
                {/* Structured Table */}
                {mat.materialTable?.columns?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">Gosthi Discussion Table</h3>
                    <div className="overflow-x-auto rounded-xl border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            {mat.materialTable.columns.map((col, idx) => (
                              <TableHead key={idx} className="font-semibold">
                                {col}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {mat.materialTable.rows.map((row, rIdx) => (
                            <TableRow key={rIdx}>
                              {mat.materialTable.columns.map((_, cIdx) => (
                                <TableCell key={cIdx} className="whitespace-normal">
                                  {row.cells[cIdx] || "-"}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {/* Download Links */}
                {mat.materialLinks?.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold">PDF &amp; Box Resources</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {mat.materialLinks.map((lk, idx) => (
                        <a
                          key={idx}
                          href={lk.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-3 rounded-xl border bg-background p-3.5 transition-all hover:border-primary hover:bg-accent/30"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              {lk.kind === "BOX" ? (
                                <Box className="size-5" />
                              ) : (
                                <FileText className="size-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{lk.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {lk.kind} {lk.fileSizeLabel ? `• ${lk.fileSizeLabel}` : ""}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                            {lk.kind === "PDF" ? (
                              <>
                                <Download className="size-4" /> Download
                              </>
                            ) : (
                              <>
                                <ExternalLink className="size-4" /> Open
                              </>
                            )}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
