"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Phone,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

type AuthMode = "SIGN_IN" | "GENERATE_PASSWORD" | "FORGOT_PASSWORD";

interface SeedCredential {
  role: string;
  ytkId: string;
  mobile: string;
  password: string;
  firstLogin: boolean;
}

export function LoginClient() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("SIGN_IN");

  // Sign-In state
  const [ytkId, setYtkId] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  // First-time / Forgot password state
  const [firstLoginUserName, setFirstLoginUserName] = useState("");
  const [mobile, setMobile] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Optional dev seed state
  const [seeding, setSeeding] = useState(false);
  const [seedCredentials, setSeedCredentials] = useState<SeedCredential[]>([]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ytkId, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Sign in failed.");
        return;
      }

      if (data.requiresPasswordSetup) {
        setFirstLoginUserName(data.name || data.ytkId);
        setNewPassword("");
        setConfirmPassword("");
        setMode("GENERATE_PASSWORD");
        toast.info("First-time login detected. Please generate your permanent password.");
        return;
      }

      toast.success("Welcome back to Sarvagnya!");
      const dest = data.user?.role === "ADMIN" ? "/dashboard/admin" : data.redirectTo || "/dashboard";
      router.push(dest);
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateFirstPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password must match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/first-login-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to generate password.");
        return;
      }

      toast.success("Password created! Redirecting to your dashboard...");
      const dest = data.user?.role === "ADMIN" ? "/dashboard/admin" : "/dashboard";
      router.push(dest);
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password must match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to update password.");
        return;
      }

      toast.success("Password updated! Signing you in...");
      const dest = data.user?.role === "ADMIN" ? "/dashboard/admin" : "/dashboard";
      router.push(dest);
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSeedDatabase() {
    setSeeding(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Seed failed.");
        return;
      }
      setSeedCredentials(data.credentials || []);
      toast.success(data.message);
    } catch {
      setErrorMsg("Could not connect to database for seeding.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-background">
      {/* Left Brand Showcase */}
      <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden bg-gradient-to-br from-amber-700 via-amber-800 to-stone-900 p-10 text-amber-50">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-900 text-xl font-extrabold shadow-md">
            S
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">Sarvagnya</p>
            <p className="text-xs text-amber-200/80">YTK Gosthi &amp; Sevak Portal</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <Badge className="bg-amber-200/20 text-amber-100 border-amber-300/30">
            Monthly Gosthi • Seva • Lekhan
          </Badge>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            United in Samp, Seva, and Monthly Gosthi.
          </h1>
          <p className="text-sm leading-relaxed text-amber-100/85">
            One home for Sevaks, Sah Sanchalaks, Sanchalaks, and Admins — from Pre-Planning date polls and device alerts to Sanchalak meeting materials, Aheval reporting, Prasang Lekhan, and Gun Lekhan.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-xl border border-amber-200/20 bg-white/5 p-3.5 backdrop-blur-sm">
              <p className="font-semibold text-amber-100">Pre-Planning Polls</p>
              <p className="mt-1 text-amber-200/75">2-date voting &amp; instant device alerts</p>
            </div>
            <div className="rounded-xl border border-amber-200/20 bg-white/5 p-3.5 backdrop-blur-sm">
              <p className="font-semibold text-amber-100">Aheval &amp; Materials</p>
              <p className="mt-1 text-amber-200/75">Role-protected Sanchalak resources</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-amber-200/70">
          Jay Swaminarayan • Sarvagnya Community Management
        </p>

        <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-amber-500/20 blur-3xl" />
      </div>

      {/* Right Auth Column */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md space-y-5">
          {/* Mobile Header */}
          <div className="flex items-center justify-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              S
            </div>
            <div>
              <p className="text-lg font-bold">Sarvagnya</p>
              <p className="text-xs text-muted-foreground">YTK Gosthi Portal</p>
            </div>
          </div>

          <Card className="shadow-lg border-border/80">
            <CardHeader className="space-y-1">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold">
                  {mode === "SIGN_IN" && "Sign In with YTK ID"}
                  {mode === "GENERATE_PASSWORD" && "Generate Your Password"}
                  {mode === "FORGOT_PASSWORD" && "Reset Password"}
                </CardTitle>
                {mode !== "SIGN_IN" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMode("SIGN_IN");
                      setErrorMsg("");
                    }}
                  >
                    <ArrowLeft className="size-4" /> Back
                  </Button>
                )}
              </div>
              <CardDescription>
                {mode === "SIGN_IN" &&
                  "Enter your YTK ID and password. First-time users will be guided to generate a new password."}
                {mode === "GENERATE_PASSWORD" &&
                  `Welcome ${firstLoginUserName || ytkId.toUpperCase()}! Since this is your first login, set a personal password to continue.`}
                {mode === "FORGOT_PASSWORD" &&
                  "Enter your registered mobile number (+91) and set a new password to sign right in."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {errorMsg && (
                <Alert variant="destructive">
                  <AlertTitle>Attention</AlertTitle>
                  <AlertDescription>{errorMsg}</AlertDescription>
                </Alert>
              )}

              {mode === "SIGN_IN" && (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ytkId">YTK ID</Label>
                    <div className="relative">
                      <UserCheck className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="ytkId"
                        placeholder="e.g. YTK-101 or ADMIN-01"
                        value={ytkId}
                        onChange={(e) => setYtkId(e.target.value)}
                        className="pl-9 uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("FORGOT_PASSWORD");
                          setErrorMsg("");
                          setNewPassword("");
                          setConfirmPassword("");
                        }}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPass ? "text" : "password"}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-9 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        tabIndex={-1}
                      >
                        {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" className="w-full h-10" disabled={loading}>
                    {loading ? "Signing In..." : "Sign In"}
                  </Button>
                </form>
              )}

              {mode === "GENERATE_PASSWORD" && (
                <form onSubmit={handleGenerateFirstPassword} className="space-y-4">
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                    <div className="flex items-center gap-2 font-semibold">
                      <KeyRound className="size-4" /> First-Time Login Setup
                    </div>
                    <p className="mt-1">
                      Generate your personal password below. After saving, you will be redirected directly to the Home dashboard.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="firstNewPass">New Password</Label>
                    <div className="relative">
                      <Input
                        id="firstNewPass"
                        type={showNewPass ? "text" : "password"}
                        placeholder="Minimum 6 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass((v) => !v)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                        tabIndex={-1}
                      >
                        {showNewPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="firstConfirmPass">Confirm Password</Label>
                    <Input
                      id="firstConfirmPass"
                      type={showNewPass ? "text" : "password"}
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full h-10" disabled={loading}>
                    <CheckCircle2 className="size-4" />
                    {loading ? "Saving Password..." : "Generate Password & Continue"}
                  </Button>
                </form>
              )}

              {mode === "FORGOT_PASSWORD" && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="forgotMobile">Registered Mobile Number</Label>
                    <div className="flex">
                      <span className="inline-flex items-center gap-1 rounded-l-lg border border-r-0 border-input bg-muted px-3 text-sm font-medium text-muted-foreground">
                        <Phone className="size-3.5" /> +91
                      </span>
                      <Input
                        id="forgotMobile"
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className="rounded-l-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="forgotNewPass">New Password</Label>
                    <Input
                      id="forgotNewPass"
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="forgotConfirmPass">Confirm Password</Label>
                    <Input
                      id="forgotConfirmPass"
                      type="password"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button type="submit" className="w-full h-10" disabled={loading}>
                    {loading ? "Updating Password..." : "Update Password & Sign In"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Developer / Demo Seeding Helper */}
          <Card className="border-dashed bg-muted/30">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Database className="size-4 text-primary" />
                  Quick Start Demo Data
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={handleSeedDatabase}
                  disabled={seeding}
                >
                  <Sparkles className="size-3" />
                  {seeding ? "Seeding..." : "Seed / View Demo Logins"}
                </Button>
              </div>
              {seedCredentials.length > 0 && (
                <>
                  <Separator />
                  <div className="space-y-1.5">
                    {seedCredentials.map((cred) => (
                      <button
                        key={cred.ytkId}
                        type="button"
                        onClick={() => {
                          setMode("SIGN_IN");
                          setYtkId(cred.ytkId);
                          setPassword(cred.password);
                          setErrorMsg("");
                        }}
                        className="flex w-full items-center justify-between rounded-lg border bg-background px-2.5 py-1.5 text-left text-xs transition-colors hover:border-primary hover:bg-accent/30"
                      >
                        <span>
                          <span className="font-semibold">{cred.role}</span>{" "}
                          <span className="font-mono text-muted-foreground">({cred.ytkId})</span>
                        </span>
                        <Badge variant={cred.firstLogin ? "default" : "secondary"} className="text-[10px]">
                          {cred.firstLogin ? "1st Login Flow" : "Fill"}
                        </Badge>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
