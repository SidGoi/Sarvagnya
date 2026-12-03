"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  ROLE_LABELS,
  stripMobileCountryPrefix,
} from "@/lib/constants";
import type { UserDTO } from "@/types/models";
import { toast } from "sonner";

function toDateInputValue(val?: string | null): string {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function ProfilePage() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [locating, setLocating] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [city, setCity] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [liveLocation, setLiveLocation] = useState<{
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    capturedAt?: string | null;
    mapUrl?: string;
  }>({});

  const [maritalStatus, setMaritalStatus] = useState<"UNMARRIED" | "MARRIED" | "OTHER">("UNMARRIED");
  const [marriageDate, setMarriageDate] = useState("");
  const [father, setFather] = useState({ name: "", mobile: "", profession: "" });
  const [mother, setMother] = useState({ name: "", mobile: "", profession: "" });
  const [brothers, setBrothers] = useState<Array<{ name: string; mobile: string; profession: string }>>([
    { name: "", mobile: "", profession: "" },
  ]);
  const [familyNotes, setFamilyNotes] = useState("");

  const [profession, setProfession] = useState({
    occupation: "",
    companyOrBusiness: "",
    designation: "",
    workAddress: "",
    details: "",
  });
  const [pravruti, setPravruti] = useState({
    currentPravruti: "",
    mandalOrCenter: "",
    responsibilities: "",
  });
  const [utsavSevas, setUtsavSevas] = useState<
    Array<{ utsavName: string; year: string; sevaRole: string; notes: string }>
  >([]);
  const [education, setEducation] = useState({
    highestQualification: "",
    degree: "",
    institution: "",
    passingYear: "",
    details: "",
  });
  const [skillsText, setSkillsText] = useState("");
  const [skillsNotes, setSkillsNotes] = useState("");
  const [achievements, setAchievements] = useState<
    Array<{ title: string; year: string; description: string }>
  >([]);

  const hydrateForm = useCallback((u: UserDTO) => {
    setUser(u);
    setName(u.name || "");
    setEmail(u.email || "");
    setMobile(stripMobileCountryPrefix(u.mobile));
    setCity(u.city || "");
    setDateOfBirth(toDateInputValue(u.dateOfBirth));
    setCurrentAddress(u.currentAddress || "");
    setLiveLocation(u.liveLocation || {});

    setMaritalStatus(u.family?.maritalStatus || "UNMARRIED");
    setMarriageDate(toDateInputValue(u.family?.marriageDate));
    setFather({
      name: u.family?.father?.name || "",
      mobile: stripMobileCountryPrefix(u.family?.father?.mobile),
      profession: u.family?.father?.profession || "",
    });
    setMother({
      name: u.family?.mother?.name || "",
      mobile: stripMobileCountryPrefix(u.family?.mother?.mobile),
      profession: u.family?.mother?.profession || "",
    });
    const br = (u.family?.brothers || []).map((b) => ({
      name: b.name || "",
      mobile: stripMobileCountryPrefix(b.mobile),
      profession: b.profession || "",
    }));
    setBrothers(br.length > 0 ? br : [{ name: "", mobile: "", profession: "" }]);
    setFamilyNotes(u.family?.additionalNotes || "");

    setProfession({
      occupation: u.professionDetails?.occupation || "",
      companyOrBusiness: u.professionDetails?.companyOrBusiness || "",
      designation: u.professionDetails?.designation || "",
      workAddress: u.professionDetails?.workAddress || "",
      details: u.professionDetails?.details || "",
    });
    setPravruti({
      currentPravruti: u.pravrutiDetails?.currentPravruti || "",
      mandalOrCenter: u.pravrutiDetails?.mandalOrCenter || "",
      responsibilities: u.pravrutiDetails?.responsibilities || "",
    });
    setUtsavSevas(
      (u.utsavSamaiyaSeva || []).map((x) => ({
        utsavName: x.utsavName || "",
        year: x.year || "",
        sevaRole: x.sevaRole || "",
        notes: x.notes || "",
      }))
    );
    setEducation({
      highestQualification: u.educationDetails?.highestQualification || "",
      degree: u.educationDetails?.degree || "",
      institution: u.educationDetails?.institution || "",
      passingYear: u.educationDetails?.passingYear || "",
      details: u.educationDetails?.details || "",
    });
    setSkillsText((u.skills || []).join(", "));
    setSkillsNotes(u.skillsNotes || "");
    setAchievements(
      (u.achievements || []).map((a) => ({
        title: a.title || "",
        year: a.year || "",
        description: a.description || "",
      }))
    );
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.user) hydrateForm(data.user);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [hydrateForm]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Invalid photo format. Please select a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Photo must be under 5 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "profile-photo");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      setUser((prev) =>
        prev
          ? {
              ...prev,
              photo: {
                url: data.url,
                publicId: data.publicId,
                status: "PENDING",
                rejectionReason: "",
              },
            }
          : prev
      );
      toast.success("Photo uploaded to Cloudinary! Sent to Admin for verification.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload photo.");
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  function handleTrackLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      toast.error("Geolocation is not supported on this browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const mapUrl = `https://maps.google.com/?q=${latitude},${longitude}`;
        const loc = {
          latitude,
          longitude,
          accuracy,
          capturedAt: new Date().toISOString(),
          mapUrl,
        };
        setLiveLocation(loc);

        // Attempt optional reverse geocoding to help populate manual address
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );
          if (resp.ok) {
            const geo = await resp.json();
            if (geo.display_name && !currentAddress.trim()) {
              setCurrentAddress(geo.display_name);
            }
            const detectedCity =
              geo.address?.city || geo.address?.town || geo.address?.state_district;
            if (detectedCity && !city.trim()) {
              setCity(detectedCity);
            }
          }
        } catch {
          // Reverse lookup optional; coordinates remain captured
        }

        toast.success("Live GPS coordinates captured! Remember to click Save Profile.");
        setLocating(false);
      },
      (err) => {
        toast.error(
          err.message || "Unable to fetch GPS location. Please allow location access."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          mobile,
          city,
          dateOfBirth: dateOfBirth || null,
          currentAddress,
          liveLocation,
          family: {
            maritalStatus,
            marriageDate: maritalStatus === "MARRIED" ? marriageDate || null : null,
            father,
            mother,
            brothers,
            additionalNotes: familyNotes,
          },
          professionDetails: profession,
          pravrutiDetails: pravruti,
          utsavSamaiyaSeva: utsavSevas.filter((u) => u.utsavName.trim()),
          educationDetails: education,
          skills,
          skillsNotes,
          achievements: achievements.filter((a) => a.title.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update profile.");
      }
      if (data.user) hydrateForm(data.user);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (user.role === "ADMIN") {
    return (
      <Alert>
        <AlertTitle>Admin Profile Notice</AlertTitle>
        <AlertDescription>
          Member profiles (Photo verification, Family details, Utsav Seva, etc.) apply to Sevak, Sah Sanchalak, and Sanchalak accounts. Use Admin Overview &amp; Users to manage accounts.
        </AlertDescription>
      </Alert>
    );
  }

  const photoStatus = user.photo?.status || "NONE";

  return (
    <form onSubmit={handleSaveProfile} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">
            Update your current photo, address, live location, family, education, profession &amp; seva details.
          </p>
        </div>
        <Button type="submit" disabled={saving} className="w-fit">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving..." : "Save All Changes"}
        </Button>
      </div>

      {/* Photo Verification Card */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <div className="relative">
            <Avatar className="size-24 border-2 border-primary/25 shadow-sm">
              <AvatarImage src={user.photo?.url || undefined} alt={user.name} className="object-cover" />
              <AvatarFallback className="bg-primary/10 text-2xl font-bold text-primary">
                {user.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold">{user.ytkId}</span>
              <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
              {photoStatus === "VERIFIED" && (
                <Badge className="bg-emerald-600 text-white">
                  <CheckCircle2 className="size-3" /> Photo Verified by Admin
                </Badge>
              )}
              {photoStatus === "PENDING" && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-900">
                  <ShieldAlert className="size-3" /> Pending Admin Verification
                </Badge>
              )}
              {photoStatus === "REJECTED" && (
                <Badge variant="destructive">
                  <XCircle className="size-3" /> Rejected — Re-upload Required
                </Badge>
              )}
            </div>

            {photoStatus === "REJECTED" && user.photo?.rejectionReason && (
              <p className="text-xs font-medium text-destructive">
                Reason: {user.photo.rejectionReason}
              </p>
            )}

            <p className="text-xs text-muted-foreground">
              Upload a clear recent portrait photo (JPEG, PNG, or WebP, max 5 MB). Every newly uploaded photo goes to Admin for verification.
            </p>

            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs font-medium shadow-xs transition-colors hover:bg-accent">
                {uploadingPhoto ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Camera className="size-4 text-primary" />
                )}
                <span>{uploadingPhoto ? "Uploading to Cloudinary..." : "Upload Current Photo"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="basic" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-muted p-1">
          <TabsTrigger value="basic">Basic &amp; Address</TabsTrigger>
          <TabsTrigger value="family">Family Details</TabsTrigger>
          <TabsTrigger value="career">Profession &amp; Education</TabsTrigger>
          <TabsTrigger value="seva">Pravruti &amp; Utsav Seva</TabsTrigger>
          <TabsTrigger value="skills">Skills &amp; Achievements</TabsTrigger>
        </TabsList>

        {/* Tab 1: Basic & Address */}
        <TabsContent value="basic">
          <Card>
            <CardHeader>
              <CardTitle>Personal Info &amp; Current Address</CardTitle>
              <CardDescription>
                Default +91 prefix is applied to Indian mobile numbers. Use Track My Live Location to attach current coordinates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>YTK ID</Label>
                  <Input value={user.ytkId} disabled className="font-mono bg-muted" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profName">Full Name *</Label>
                  <Input
                    id="profName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profEmail">Email ID</Label>
                  <Input
                    id="profEmail"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profMobile">Mobile Number *</Label>
                  <div className="flex">
                    <span className="inline-flex items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
                      +91
                    </span>
                    <Input
                      id="profMobile"
                      type="tel"
                      placeholder="10-digit mobile"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="rounded-l-none"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profCity">City</Label>
                  <Input
                    id="profCity"
                    placeholder="e.g. Ahmedabad"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profDob">Birth Date</Label>
                  <Input
                    id="profDob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="profAddress">Current Address (Manual Entry)</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleTrackLocation}
                    disabled={locating}
                  >
                    {locating ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Navigation className="size-4 text-primary" />
                    )}
                    {locating ? "Tracking Location..." : "Track My Live Location"}
                  </Button>
                </div>
                <Textarea
                  id="profAddress"
                  rows={3}
                  placeholder="Enter manual address: House / Flat No., Society / Apartment, Landmark, Street / Area, City, State, Pincode"
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                />
                {liveLocation.latitude != null && liveLocation.longitude != null && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="size-3.5 text-primary" />
                      Live GPS: {liveLocation.latitude.toFixed(5)},{" "}
                      {liveLocation.longitude.toFixed(5)}
                    </span>
                    {liveLocation.mapUrl && (
                      <a
                        href={liveLocation.mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        View on Map <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Family Details */}
        <TabsContent value="family">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-5 text-primary" /> Family Details (In Depth)
              </CardTitle>
              <CardDescription>
                Include marital status, marriage date, and complete details (Name, Mobile Number, Profession) for Father, Mother, and Brother(s).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Marital Status</Label>
                  <Select
                    value={maritalStatus}
                    onValueChange={(v) => {
                      if (v === "UNMARRIED" || v === "MARRIED" || v === "OTHER") {
                        setMaritalStatus(v);
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNMARRIED">Unmarried</SelectItem>
                      <SelectItem value="MARRIED">Married</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {maritalStatus === "MARRIED" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="marriageDate">Marriage Date</Label>
                    <Input
                      id="marriageDate"
                      type="date"
                      value={marriageDate}
                      onChange={(e) => setMarriageDate(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* Father */}
              <div className="rounded-xl border p-4 space-y-3">
                <p className="text-sm font-semibold">Father Details</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    placeholder="Father's Name"
                    value={father.name}
                    onChange={(e) => setFather({ ...father, name: e.target.value })}
                  />
                  <Input
                    placeholder="Mobile Number (+91)"
                    value={father.mobile}
                    onChange={(e) => setFather({ ...father, mobile: e.target.value })}
                  />
                  <Input
                    placeholder="Profession"
                    value={father.profession}
                    onChange={(e) => setFather({ ...father, profession: e.target.value })}
                  />
                </div>
              </div>

              {/* Mother */}
              <div className="rounded-xl border p-4 space-y-3">
                <p className="text-sm font-semibold">Mother Details</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    placeholder="Mother's Name"
                    value={mother.name}
                    onChange={(e) => setMother({ ...mother, name: e.target.value })}
                  />
                  <Input
                    placeholder="Mobile Number (+91)"
                    value={mother.mobile}
                    onChange={(e) => setMother({ ...mother, mobile: e.target.value })}
                  />
                  <Input
                    placeholder="Profession"
                    value={mother.profession}
                    onChange={(e) => setMother({ ...mother, profession: e.target.value })}
                  />
                </div>
              </div>

              {/* Brothers */}
              <div className="rounded-xl border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Brother Details</p>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      setBrothers((prev) => [...prev, { name: "", mobile: "", profession: "" }])
                    }
                  >
                    <Plus className="size-3.5" /> Add Brother
                  </Button>
                </div>
                {brothers.map((b, idx) => (
                  <div key={idx} className="grid gap-3 sm:grid-cols-3 items-center">
                    <Input
                      placeholder={`Brother ${idx + 1} Name`}
                      value={b.name}
                      onChange={(e) =>
                        setBrothers((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                        )
                      }
                    />
                    <Input
                      placeholder="Mobile Number (+91)"
                      value={b.mobile}
                      onChange={(e) =>
                        setBrothers((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, mobile: e.target.value } : row
                          )
                        )
                      }
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Profession"
                        value={b.profession}
                        onChange={(e) =>
                          setBrothers((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, profession: e.target.value } : row
                            )
                          )
                        }
                      />
                      {brothers.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setBrothers((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="familyNotes">Additional Family Details (Sisters, Spouse, Joint Family Notes)</Label>
                <Textarea
                  id="familyNotes"
                  rows={3}
                  placeholder="Share any additional family members or background notes..."
                  value={familyNotes}
                  onChange={(e) => setFamilyNotes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Profession & Education */}
        <TabsContent value="career" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="size-5 text-primary" /> Profession Related
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Occupation / Field</Label>
                <Input
                  placeholder="e.g. Software Engineer, Business, CA"
                  value={profession.occupation}
                  onChange={(e) => setProfession({ ...profession, occupation: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Company / Business Name</Label>
                <Input
                  value={profession.companyOrBusiness}
                  onChange={(e) =>
                    setProfession({ ...profession, companyOrBusiness: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Designation / Role</Label>
                <Input
                  value={profession.designation}
                  onChange={(e) => setProfession({ ...profession, designation: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Work Location / Office Address</Label>
                <Input
                  value={profession.workAddress}
                  onChange={(e) => setProfession({ ...profession, workAddress: e.target.value })}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Additional Work / Business Details</Label>
                <Textarea
                  rows={2}
                  value={profession.details}
                  onChange={(e) => setProfession({ ...profession, details: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="size-5 text-primary" /> Education Related
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Highest Qualification</Label>
                <Input
                  placeholder="e.g. B.E., MBA, M.Sc"
                  value={education.highestQualification}
                  onChange={(e) =>
                    setEducation({ ...education, highestQualification: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Degree / Specialization</Label>
                <Input
                  value={education.degree}
                  onChange={(e) => setEducation({ ...education, degree: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>College / University</Label>
                <Input
                  value={education.institution}
                  onChange={(e) => setEducation({ ...education, institution: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Passing Year</Label>
                <Input
                  placeholder="e.g. 2022"
                  value={education.passingYear}
                  onChange={(e) => setEducation({ ...education, passingYear: e.target.value })}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Academic Notes</Label>
                <Textarea
                  rows={2}
                  value={education.details}
                  onChange={(e) => setEducation({ ...education, details: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Pravruti & Utsav-Samaiya Seva */}
        <TabsContent value="seva" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HeartHandshake className="size-5 text-primary" /> Pravruti Related
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Current Pravruti / Seva Vibhag</Label>
                <Input
                  placeholder="e.g. Yuva Mandal, Bal Mandal, Satsang Pravruti"
                  value={pravruti.currentPravruti}
                  onChange={(e) =>
                    setPravruti({ ...pravruti, currentPravruti: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Mandal / Center</Label>
                <Input
                  value={pravruti.mandalOrCenter}
                  onChange={(e) =>
                    setPravruti({ ...pravruti, mandalOrCenter: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Ongoing Responsibilities</Label>
                <Textarea
                  rows={2}
                  value={pravruti.responsibilities}
                  onChange={(e) =>
                    setPravruti({ ...pravruti, responsibilities: e.target.value })
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Utsav - Samaiya Seva</CardTitle>
                <CardDescription>Record major Utsav and Samaiya seva experiences</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setUtsavSevas((prev) => [
                    ...prev,
                    { utsavName: "", year: "", sevaRole: "", notes: "" },
                  ])
                }
              >
                <Plus className="size-4" /> Add Utsav Seva
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {utsavSevas.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No Utsav - Samaiya Seva entries added yet. Click &ldquo;Add Utsav Seva&rdquo; to record one.
                </p>
              ) : (
                utsavSevas.map((item, idx) => (
                  <div key={idx} className="rounded-xl border p-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        placeholder="Utsav / Samaiya Name"
                        value={item.utsavName}
                        onChange={(e) =>
                          setUtsavSevas((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, utsavName: e.target.value } : r
                            )
                          )
                        }
                      />
                      <Input
                        placeholder="Year (e.g. 2024)"
                        value={item.year}
                        onChange={(e) =>
                          setUtsavSevas((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, year: e.target.value } : r))
                          )
                        }
                      />
                      <div className="flex gap-2">
                        <Input
                          placeholder="Seva Role / Department"
                          value={item.sevaRole}
                          onChange={(e) =>
                            setUtsavSevas((prev) =>
                              prev.map((r, i) =>
                                i === idx ? { ...r, sevaRole: e.target.value } : r
                              )
                            )
                          }
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setUtsavSevas((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <Input
                      placeholder="Seva details or notes"
                      value={item.notes}
                      onChange={(e) =>
                        setUtsavSevas((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, notes: e.target.value } : r))
                        )
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Skills & Achievements */}
        <TabsContent value="skills" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-5 text-primary" /> Skill Related
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Skills (comma-separated)</Label>
                <Input
                  placeholder="e.g. Video Editing, Public Speaking, Graphic Design, First Aid"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Skill Experience Notes</Label>
                <Textarea
                  rows={2}
                  value={skillsNotes}
                  onChange={(e) => setSkillsNotes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Award className="size-5 text-primary" /> Achievements
                </CardTitle>
                <CardDescription>Academic, professional, or seva milestones</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setAchievements((prev) => [...prev, { title: "", year: "", description: "" }])
                }
              >
                <Plus className="size-4" /> Add Achievement
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {achievements.length === 0 ? (
                <p className="text-sm text-muted-foreground">No achievements added yet.</p>
              ) : (
                achievements.map((ach, idx) => (
                  <div key={idx} className="rounded-xl border p-4 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Input
                        className="sm:col-span-2"
                        placeholder="Achievement Title"
                        value={ach.title}
                        onChange={(e) =>
                          setAchievements((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r))
                          )
                        }
                      />
                      <div className="flex gap-2">
                        <Input
                          placeholder="Year"
                          value={ach.year}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((r, i) => (i === idx ? { ...r, year: e.target.value } : r))
                            )
                          }
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() =>
                            setAchievements((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <Input
                      placeholder="Short description"
                      value={ach.description}
                      onChange={(e) =>
                        setAchievements((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, description: e.target.value } : r
                          )
                        )
                      }
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </form>
  );
}
