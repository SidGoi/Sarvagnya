"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  UserCheck,
  UserCircle2,
  Users,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ROLE_LABELS, type UserRole } from "@/lib/constants";
import type { UserDTO } from "@/types/models";
import { toast } from "sonner";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

function getNavItems(role: UserRole): NavItem[] {
  if (role === "ADMIN") {
    return [
      { label: "Admin Overview", href: "/dashboard/admin", icon: ShieldCheck },
      { label: "Users & Roles", href: "/dashboard/admin/users", icon: Users },
      { label: "Photo Verification", href: "/dashboard/admin/photos", icon: UserCheck },
      { label: "Gosthi Groups", href: "/dashboard/admin/groups", icon: UsersRound },
      { label: "Monthly Materials", href: "/dashboard/material", icon: FileSpreadsheet },
      { label: "Announcements", href: "/dashboard/announcements", icon: Megaphone },
      { label: "Aheval Reports", href: "/dashboard/aheval", icon: ClipboardCheck },
      { label: "Prasang Lekhan", href: "/dashboard/prasang-lekhan", icon: BookOpen },
      { label: "Gun Lekhan", href: "/dashboard/gun-lekhan", icon: Award },
    ];
  }

  const base: NavItem[] = [
    { label: "Home", href: "/dashboard", icon: LayoutDashboard },
    { label: "Profile", href: "/dashboard/profile", icon: UserCircle2 },
    { label: "My Batch List", href: "/dashboard/batch-list", icon: Users },
    { label: "My Gosthi Mate", href: "/dashboard/gosthi-mates", icon: UsersRound },
    { label: "Prasang Lekhan", href: "/dashboard/prasang-lekhan", icon: BookOpen },
    { label: "Gun Lekhan", href: "/dashboard/gun-lekhan", icon: Award },
    { label: "Announcement", href: "/dashboard/announcements", icon: Megaphone },
  ];

  if (role === "SANCHALAK") {
    base.push(
      { label: "Meeting Material", href: "/dashboard/material", icon: FileSpreadsheet, badge: "Sanchalak" },
      { label: "Pre Planning", href: "/dashboard/pre-planning", icon: CalendarClock },
      { label: "Aheval (Attendance)", href: "/dashboard/aheval", icon: ClipboardCheck }
    );
  }

  return base;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function DashboardShell({
  user,
  children,
}: {
  user: UserDTO;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = getNavItems(user.role);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Signed out successfully.");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out.");
      setLoggingOut(false);
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <span className="text-lg font-extrabold tracking-tight">S</span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-bold tracking-tight text-foreground">
            Sarvagnya
          </p>
          <p className="truncate text-xs text-muted-foreground">YTK Gosthi Portal</p>
        </div>
      </div>

      <div className="border-b px-4 py-3.5">
        <div className="flex items-center gap-3 rounded-xl bg-accent/50 p-2.5">
          <Avatar className="size-10 border border-primary/20">
            <AvatarImage src={user.photo?.url || undefined} alt={user.name} />
            <AvatarFallback className="bg-primary/15 text-primary font-semibold">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                {ROLE_LABELS[user.role]}
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">
                {user.ytkId}
              </span>
            </div>
          </div>
        </div>
        {user.gosthiGroup && typeof user.gosthiGroup === "object" && (
          <p className="mt-2 truncate px-1 text-xs text-muted-foreground">
            Group:{" "}
            <span className="font-medium text-foreground">{user.gosthiGroup.name}</span>
          </p>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard" || item.href === "/dashboard/admin"
              ? pathname === item.href
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground/75 hover:bg-accent hover:text-foreground"
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <Badge
                  variant={isActive ? "secondary" : "outline"}
                  className="h-4 px-1.5 text-[10px]"
                >
                  {item.badge}
                </Badge>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut className="size-4" />
          {loggingOut ? "Signing out..." : "Sign Out"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r bg-sidebar lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button variant="outline" size="icon" className="lg:hidden">
                    <Menu className="size-5" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                }
              />
              <SheetContent side="left" className="w-72 p-0" showCloseButton={false}>
                <SheetHeader className="sr-only">
                  <SheetTitle>Navigation Menu</SheetTitle>
                </SheetHeader>
                {SidebarContent}
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                Jay Swaminarayan, {user.name.split(" ")[0]}
              </p>
              <p className="hidden text-xs text-muted-foreground sm:block">
                {user.batch ? `Batch: ${user.batch}` : ROLE_LABELS[user.role]}
                {user.city ? ` • ${user.city}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user.role !== "ADMIN" && user.photo?.status !== "VERIFIED" && (
              <Link href="/dashboard/profile" className="hidden sm:inline-flex">
                <Badge
                  variant={user.photo?.status === "REJECTED" ? "destructive" : "secondary"}
                  className="cursor-pointer gap-1 px-2.5 py-1"
                >
                  {user.photo?.status === "PENDING"
                    ? "Photo Verification Pending"
                    : user.photo?.status === "REJECTED"
                    ? "Photo Rejected — Re-upload"
                    : "Upload Photo for Verification"}
                </Badge>
              </Link>
            )}
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
