"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, CheckCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

interface NotificationItem {
  _id: string;
  title: string;
  body: string;
  type: "ANNOUNCEMENT" | "POLL" | "PHOTO_STATUS" | "GOSTHI";
  link?: string;
  isRead: boolean;
  createdAt: string;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function NotificationBell() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    "default"
  );
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initialLoadRef = useRef(true);

  const showDeviceNotification = useCallback((item: NotificationItem) => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "granted") {
      try {
        const n = new Notification(item.title, {
          body: item.body,
          icon: "/icon.svg",
        });
        n.onclick = () => {
          window.focus();
          if (item.link) window.location.href = item.link;
        };
      } catch {
        // Ignore browser notification errors in restricted contexts
      }
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const nextList: NotificationItem[] = data.notifications || [];
      setItems(nextList);
      setUnreadCount(data.unreadCount || 0);

      if (initialLoadRef.current) {
        nextList.forEach((n) => seenIdsRef.current.add(n._id));
        initialLoadRef.current = false;
      } else {
        for (const item of nextList) {
          if (!seenIdsRef.current.has(item._id)) {
            seenIdsRef.current.add(item._id);
            if (!item.isRead) {
              toast.info(item.title, { description: item.body });
              showDeviceNotification(item);
            }
          }
        }
      }
    } catch {
      // ignore silent polling errors
    }
  }, [showDeviceNotification]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (typeof window !== "undefined") {
        const perm =
          "Notification" in window ? Notification.permission : ("unsupported" as const);
        if (active) setPermission(perm);
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.register("/sw.js").catch(() => {});
        }
      }
      await fetchNotifications();
    };
    void init();
    const timer = setInterval(() => void fetchNotifications(), 25000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [fetchNotifications]);

  async function enableDeviceAlerts() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Browser notifications are not supported on this device.");
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result !== "granted") {
      toast.warning("Notification permission was not granted.");
      return;
    }

    toast.success("Device notifications enabled for Gosthi polls & announcements!");

    try {
      const keyRes = await fetch("/api/notifications/subscribe");
      if (keyRes.ok && "serviceWorker" in navigator) {
        const keyData = await keyRes.json();
        if (keyData.webPushEnabled && keyData.publicKey) {
          const registration = await navigator.serviceWorker.ready;
          const sub = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
          });
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub.toJSON()),
          });
        }
      }
    } catch {
      // Native browser notifications remain active even without VAPID push
    }
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  async function markSingleRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="icon" className="relative rounded-full">
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
            <span className="sr-only">Notifications</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted-foreground">
              {unreadCount} unread alert{unreadCount === 1 ? "" : "s"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {permission !== "granted" && permission !== "unsupported" && (
              <Button size="xs" variant="secondary" onClick={enableDeviceAlerts}>
                <BellRing className="size-3" />
                Enable Alerts
              </Button>
            )}
            {unreadCount > 0 && (
              <Button size="xs" variant="ghost" onClick={markAllRead}>
                <CheckCheck className="size-3.5" />
                Read all
              </Button>
            )}
          </div>
        </div>

        <ScrollArea className="max-h-80">
          {items.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No notifications yet.
            </div>
          ) : (
            <div className="divide-y">
              {items.map((item) => (
                <div
                  key={item._id}
                  className={`flex flex-col gap-1 px-4 py-3 text-xs transition-colors ${
                    item.isRead ? "bg-background" : "bg-accent/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={item.isRead ? "outline" : "default"} className="text-[10px]">
                        {item.type}
                      </Badge>
                      <span className="font-semibold text-foreground">{item.title}</span>
                    </div>
                  </div>
                  <p className="text-muted-foreground line-clamp-2">{item.body}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span>
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={() => markSingleRead(item._id)}
                          className="font-medium text-primary hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                      {item.link && (
                        <Link
                          href={item.link}
                          onClick={() => !item.isRead && markSingleRead(item._id)}
                          className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                        >
                          Open <ExternalLink className="size-2.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
