"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertTriangle,
  Clock,
  MapPin,
  Navigation,
  Trash2,
  Loader2,
} from "lucide-react";
import { ScheduleCategory } from "@prisma/client";
import {
  previewScheduleConflicts,
  type ScheduleConflict,
} from "@/modules/intelligence/conflictDetector";
import {
  upsertScheduleItemAction,
  moveScheduleItemAction,
  deleteScheduleItemAction,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface CalendarEventDTO {
  id: string;
  title: string;
  category: ScheduleCategory;
  startTime: string;
  endTime: string;
  locationName: string | null;
  locationAddress: string | null;
  estimatedTravelMinutes: number;
  reminderMinutesBefore: number;
  notes: string | null;
  contactNames: string[];
}

interface CalendarViewProps {
  events: CalendarEventDTO[];
  conflicts: ScheduleConflict[];
  workingHoursStart: string;
  workingHoursEnd: string;
}

type ViewMode = "daily" | "weekly" | "monthly";

const CATEGORY_COLORS: Record<ScheduleCategory, string> = {
  APPOINTMENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  CLASS: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
  WORK: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  ERRAND: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  BIRTHDAY: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-500/15 dark:text-pink-300 dark:border-pink-500/30",
  MEETING: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
  PARTY: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/30",
  FESTIVAL: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  DEADLINE: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
};

function toLocalInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function sameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfWeek(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

export function CalendarView({
  events,
  conflicts,
  workingHoursStart,
  workingHoursEnd,
}: CalendarViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [view, setView] = useState<ViewMode>("weekly");
  const [anchorDate, setAnchorDate] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ScheduleCategory>("MEETING");
  const [startInput, setStartInput] = useState(() =>
    toLocalInputValue(new Date())
  );
  const [endInput, setEndInput] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 3600000))
  );
  const [locationName, setLocationName] = useState("");
  const [travelMinutes, setTravelMinutes] = useState("15");
  const [reminderMinutes, setReminderMinutes] = useState("15");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  const conflictIds = useMemo(
    () =>
      new Set(
        conflicts.flatMap((c) =>
          c.type === "OVER_SCHEDULED" ? [] : [c.firstItemId, c.secondItemId]
        )
      ),
    [conflicts]
  );

  const parsedEvents = useMemo(
    () =>
      events.map((e) => ({
        ...e,
        startDate: new Date(e.startTime),
        endDate: new Date(e.endTime),
      })),
    [events]
  );

  // Live conflict preview inside Create/Edit modal
  const livePreviewConflicts = useMemo(() => {
    if (!modalOpen) return [];
    const s = new Date(startInput);
    const e = new Date(endInput);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) {
      return [];
    }
    return previewScheduleConflicts(
      parsedEvents.map((ev) => ({
        id: ev.id,
        title: ev.title,
        startTime: ev.startDate,
        endTime: ev.endDate,
        locationName: ev.locationName,
        estimatedTravelMinutes: ev.estimatedTravelMinutes,
      })),
      {
        id: editingId,
        title: title.trim() || "New Event",
        startTime: s,
        endTime: e,
        locationName: locationName.trim() || null,
        estimatedTravelMinutes: Number(travelMinutes) || 0,
      },
      { workingHoursStart, workingHoursEnd }
    );
  }, [
    modalOpen,
    startInput,
    endInput,
    parsedEvents,
    editingId,
    title,
    locationName,
    travelMinutes,
    workingHoursStart,
    workingHoursEnd,
  ]);

  function openCreateModal(date = anchorDate) {
    const start = new Date(date);
    start.setHours(10, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60000);
    setEditingId(undefined);
    setTitle("");
    setCategory("MEETING");
    setStartInput(toLocalInputValue(start));
    setEndInput(toLocalInputValue(end));
    setLocationName("");
    setTravelMinutes("15");
    setReminderMinutes("15");
    setNotes("");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(ev: CalendarEventDTO) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setCategory(ev.category);
    setStartInput(toLocalInputValue(new Date(ev.startTime)));
    setEndInput(toLocalInputValue(new Date(ev.endTime)));
    setLocationName(ev.locationName ?? "");
    setTravelMinutes(String(ev.estimatedTravelMinutes));
    setReminderMinutes(String(ev.reminderMinutesBefore));
    setNotes(ev.notes ?? "");
    setFormError(null);
    setModalOpen(true);
  }

  function shiftAnchor(direction: -1 | 1) {
    const next = new Date(anchorDate);
    if (view === "daily") next.setDate(next.getDate() + direction);
    else if (view === "weekly") next.setDate(next.getDate() + direction * 7);
    else next.setMonth(next.getMonth() + direction);
    setAnchorDate(next);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = await upsertScheduleItemAction({
        id: editingId,
        title,
        category,
        startTime: new Date(startInput).toISOString(),
        endTime: new Date(endInput).toISOString(),
        locationName: locationName || null,
        estimatedTravelMinutes: Number(travelMinutes) || 0,
        reminderMinutesBefore: Number(reminderMinutes) || 15,
        notes: notes || null,
      });
      if (res?.error) {
        setFormError(res.error);
        return;
      }
      setModalOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!editingId) return;
    startTransition(async () => {
      const res = await deleteScheduleItemAction(editingId);
      if (res?.error) {
        setFormError(res.error);
        return;
      }
      setModalOpen(false);
      router.refresh();
    });
  }

  function handleDropOnDay(targetDay: Date) {
    if (!dragEventId) return;
    const id = dragEventId;
    setDragEventId(null);
    startTransition(async () => {
      await moveScheduleItemAction({
        id,
        targetDateIso: targetDay.toISOString(),
      });
      router.refresh();
    });
  }

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      1
    );
    const gridStart = startOfWeek(firstOfMonth);
    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  const headerTitle =
    view === "daily"
      ? anchorDate.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : view === "weekly"
        ? `${weekDays[0].toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })} – ${weekDays[6].toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}`
        : anchorDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          });

  const today = new Date();

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
              <CalendarDays className="h-5 w-5" />
            </span>
            Life Calendar
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Daily, weekly &amp; monthly views with drag-and-drop rescheduling and
            live conflict checks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-card p-0.5 shadow-2xs">
            {(["daily", "weekly", "monthly"] as ViewMode[]).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={view === m ? "default" : "ghost"}
                className="h-7 px-2.5 text-xs capitalize"
                onClick={() => setView(m)}
              >
                {m}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 border-border bg-card"
              onClick={() => shiftAnchor(-1)}
              aria-label="Previous period"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 border-border bg-card text-xs"
              onClick={() => {
                const now = new Date();
                now.setHours(0, 0, 0, 0);
                setAnchorDate(now);
              }}
            >
              Today
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 border-border bg-card"
              onClick={() => shiftAnchor(1)}
              aria-label="Next period"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button size="sm" variant="warm" onClick={() => openCreateModal(anchorDate)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Event
          </Button>
        </div>
      </div>

      {/* Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                {conflicts.length} schedule conflict
                {conflicts.length > 1 ? "s" : ""} detected
              </p>
              <p className="text-amber-800 dark:text-amber-300/80">{conflicts[0].message}</p>
            </div>
          </div>
          <Badge className="bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40 w-fit">
            Drag events or click to reschedule
          </Badge>
        </div>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">{headerTitle}</h2>
        <span className="text-xs text-muted-foreground">
          Tip: Drag any event onto another day cell to reschedule
        </span>
      </div>

      {/* DAILY VIEW */}
      {view === "daily" && (
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm text-muted-foreground">
              Agenda for {headerTitle}
            </CardTitle>
            <Button
              size="sm"
              variant="secondary"
              className="text-xs"
              onClick={() => openCreateModal(anchorDate)}
            >
              + Add block
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {parsedEvents.filter((e) => sameLocalDay(e.startDate, anchorDate))
              .length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No scheduled events on this day.
              </p>
            ) : (
              parsedEvents
                .filter((e) => sameLocalDay(e.startDate, anchorDate))
                .map((ev) => {
                  const hasConflict = conflictIds.has(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => openEditModal(ev)}
                      className={`w-full text-left rounded-lg border p-3.5 transition hover:border-sky-300 dark:hover:border-sky-500/50 ${
                        hasConflict
                          ? "border-amber-300 bg-amber-50/70 dark:border-amber-500/50 dark:bg-amber-500/10"
                          : "border-border bg-muted/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            {ev.title}
                          </span>
                          <Badge
                            variant="outline"
                            className={CATEGORY_COLORS[ev.category]}
                          >
                            {ev.category}
                          </Badge>
                          {hasConflict && (
                            <Badge className="bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40 text-[10px]">
                              Conflict
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs font-mono text-muted-foreground">
                          {ev.startDate.toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}{" "}
                          –{" "}
                          {ev.endDate.toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        {ev.locationName && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-orange-500 dark:text-orange-400" />
                            {ev.locationName}
                          </span>
                        )}
                        {ev.estimatedTravelMinutes > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Navigation className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                            {ev.estimatedTravelMinutes}m commute
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
            )}
          </CardContent>
        </Card>
      )}

      {/* WEEKLY VIEW */}
      {view === "weekly" && (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((day) => {
            const dayEvents = parsedEvents.filter((e) =>
              sameLocalDay(e.startDate, day)
            );
            const isToday = sameLocalDay(day, today);
            return (
              <div
                key={day.toISOString()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnDay(day)}
                className={`min-h-64 rounded-xl border p-2.5 flex flex-col gap-2 shadow-2xs ${
                  isToday
                    ? "border-sky-300 bg-sky-50/70 dark:border-sky-500/40 dark:bg-sky-500/10"
                    : "border-border bg-card"
                }`}
              >
                <div className="flex items-center justify-between pb-1 border-b border-border/70">
                  <div>
                    <p className="text-[11px] uppercase text-muted-foreground">
                      {day.toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                    <p
                      className={`text-sm font-semibold ${
                        isToday ? "text-sky-700 dark:text-sky-300" : "text-foreground"
                      }`}
                    >
                      {day.getDate()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(day)}
                    className="h-6 w-6 rounded hover:bg-sky-100 dark:hover:bg-slate-800 flex items-center justify-center text-muted-foreground hover:text-sky-700 dark:hover:text-sky-300"
                    title="Add event to this day"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5 flex-1">
                  {dayEvents.map((ev) => {
                    const hasConflict = conflictIds.has(ev.id);
                    return (
                      <div
                        key={ev.id}
                        draggable
                        onDragStart={() => setDragEventId(ev.id)}
                        onClick={() => openEditModal(ev)}
                        className={`cursor-pointer rounded-md border p-2 text-xs transition hover:shadow-xs ${
                          CATEGORY_COLORS[ev.category]
                        } ${hasConflict ? "ring-1 ring-amber-500" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium truncate">
                            {ev.title}
                          </span>
                          {hasConflict && (
                            <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-300 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] opacity-80 mt-0.5 flex items-center gap-1">
                          <Clock className="h-2.5 w-2.5" />
                          {ev.startDate.toLocaleTimeString("en-US", {
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MONTHLY VIEW */}
      {view === "monthly" && (
        <div className="grid grid-cols-7 gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((wd) => (
            <div
              key={wd}
              className="text-center text-xs font-medium text-muted-foreground py-1"
            >
              {wd}
            </div>
          ))}
          {monthCells.map((day) => {
            const inMonth = day.getMonth() === anchorDate.getMonth();
            const isToday = sameLocalDay(day, today);
            const dayEvents = parsedEvents.filter((e) =>
              sameLocalDay(e.startDate, day)
            );
            return (
              <div
                key={day.toISOString()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnDay(day)}
                className={`min-h-24 rounded-lg border p-1.5 flex flex-col gap-1 ${
                  isToday
                    ? "border-sky-300 bg-sky-50/70 dark:border-sky-500/40 dark:bg-sky-500/10"
                    : inMonth
                      ? "border-border bg-card"
                      : "border-border/50 bg-muted/40 opacity-55"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-medium ${
                      isToday ? "text-sky-700 dark:text-sky-300 font-bold" : "text-foreground"
                    }`}
                  >
                    {day.getDate()}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCreateModal(day)}
                    className="text-muted-foreground hover:text-sky-700 dark:hover:text-sky-300 text-xs px-1"
                  >
                    +
                  </button>
                </div>
                {dayEvents.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    draggable
                    onDragStart={() => setDragEventId(ev.id)}
                    onClick={() => openEditModal(ev)}
                    className={`w-full text-left truncate rounded px-1.5 py-0.5 text-[10px] border ${
                      CATEGORY_COLORS[ev.category]
                    }`}
                  >
                    {ev.title}
                  </button>
                ))}
                {dayEvents.length > 3 && (
                  <span className="text-[10px] text-muted-foreground px-1">
                    +{dayEvents.length - 3} more
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal with Live Conflict Preview */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg border-border bg-card text-foreground">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Schedule Event" : "New Schedule Event"}
            </DialogTitle>
            <DialogDescription>
              Live conflict detection checks overlaps, commute gaps, and daily
              capacity before saving.
            </DialogDescription>
          </DialogHeader>

          {livePreviewConflicts.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 p-3 space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                Live Conflict Warning ({livePreviewConflicts.length})
              </div>
              {livePreviewConflicts.map((c) => (
                <p key={c.id} className="text-xs text-amber-800 dark:text-amber-300/90">
                  • {c.message}
                </p>
              ))}
            </div>
          )}

          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="cal-title">Title</Label>
              <Input
                id="cal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Architecture sync or dentist visit"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as ScheduleCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(CATEGORY_COLORS).map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-loc">Location</Label>
                <Input
                  id="cal-loc"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="HQ Studio B"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="cal-start">Start Time</Label>
                <Input
                  id="cal-start"
                  type="datetime-local"
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-end">End Time</Label>
                <Input
                  id="cal-end"
                  type="datetime-local"
                  value={endInput}
                  onChange={(e) => setEndInput(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="cal-travel">Commute Buffer (min)</Label>
                <Input
                  id="cal-travel"
                  type="number"
                  min={0}
                  value={travelMinutes}
                  onChange={(e) => setTravelMinutes(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cal-rem">Reminder Before (min)</Label>
                <Input
                  id="cal-rem"
                  type="number"
                  min={0}
                  value={reminderMinutes}
                  onChange={(e) => setReminderMinutes(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cal-notes">Notes</Label>
              <Textarea
                id="cal-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {editingId ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isPending}
                  onClick={handleDelete}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Delete
                </Button>
              ) : (
                <div />
              )}
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Save Changes" : "Create Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
