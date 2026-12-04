"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Bell, AlertTriangle, Clock, Check, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface ReminderItem {
  id: string;
  scheduleItemId: string;
  title: string;
  category: string;
  startTime: string;
  locationName: string | null;
  minutesUntil: number;
  isUrgent: boolean;
}

interface ConflictItem {
  id: string;
  type: "OVERLAP" | "TIGHT_COMMUTE";
  severity: "HIGH" | "MEDIUM";
  title: string;
  message: string;
  time: string;
}

export function NotificationBell() {
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  const fetchAndApply = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setReminders(data.reminders ?? []);
      setConflicts(data.conflicts ?? []);
    } catch {
      // Ignore transient network errors during polling
    }
  }, []);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setReminders(data.reminders ?? []);
        setConflicts(data.conflicts ?? []);
      } catch {
        // Ignore transient errors
      }
    };

    void poll();
    const timer = setInterval(poll, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const activeConflicts = conflicts.filter((c) => !dismissedIds.includes(c.id));
  const activeReminders = reminders.filter((r) => !dismissedIds.includes(r.id));
  const badgeCount = activeConflicts.length + activeReminders.length;

  function dismissItem(id: string) {
    setDismissedIds((prev) => [...prev, id]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Notifications and reminders"
          className="relative border-border bg-card hover:bg-amber-50 hover:border-amber-200 dark:hover:bg-slate-800 dark:hover:border-slate-700"
        >
          <Bell className="h-4 w-4 text-foreground" />
          {badgeCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white shadow-2xs">
              {badgeCount > 9 ? "9+" : badgeCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-80 sm:w-96 border-border bg-popover p-0 text-popover-foreground shadow-lg"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/40">
          <div>
            <p className="text-sm font-semibold text-foreground">Reminders &amp; Alerts</p>
            <p className="text-xs text-muted-foreground">
              Live schedule reminders &amp; conflict checks
            </p>
          </div>
          {badgeCount > 0 && (
            <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30">
              {badgeCount} active
            </Badge>
          )}
        </div>

        <ScrollArea className="max-h-80">
          {badgeCount === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              All clear — no active reminders or conflicts.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {activeConflicts.map((conflict) => (
                <div key={conflict.id} className="p-3.5 bg-amber-50/70 dark:bg-amber-500/10 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${
                          conflict.severity === "HIGH"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-amber-600 dark:text-amber-400"
                        }`}
                      />
                      <span className="text-xs font-semibold text-foreground">
                        {conflict.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissItem(conflict.id)}
                      className="text-muted-foreground hover:text-foreground"
                      title="Dismiss alert"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {conflict.message}
                  </p>
                  <Link
                    href="/planner"
                    onClick={() => setOpen(false)}
                    className="inline-block text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
                  >
                    Inspect in Smart Planner →
                  </Link>
                </div>
              ))}

              {activeReminders.map((rem) => (
                <div key={rem.id} className="p-3.5 space-y-1.5 hover:bg-muted/40">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock
                        className={`h-4 w-4 shrink-0 ${
                          rem.isUrgent ? "text-emerald-600 dark:text-emerald-400" : "text-sky-600 dark:text-sky-400"
                        }`}
                      />
                      <span className="text-xs font-medium text-foreground truncate">
                        {rem.title}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissItem(rem.id)}
                      className="text-muted-foreground hover:text-foreground shrink-0"
                      title="Acknowledge"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span>
                      {rem.minutesUntil === 0
                        ? "Starting now"
                        : rem.minutesUntil < 60
                          ? `In ${rem.minutesUntil}m`
                          : `In ${Math.round(rem.minutesUntil / 60)}h`}
                    </span>
                    {rem.locationName && (
                      <>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3" />
                          {rem.locationName}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        <Separator className="bg-border" />
        <div className="p-2 flex justify-between items-center bg-muted/30">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={fetchAndApply}
          >
            Refresh
          </Button>
          <Link
            href="/calendar"
            onClick={() => setOpen(false)}
            className="text-xs font-medium text-primary hover:underline px-2 py-1"
          >
            View full calendar
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
