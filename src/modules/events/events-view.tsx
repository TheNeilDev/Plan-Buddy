"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  PartyPopper,
  MapPin,
  Users,
  CheckCircle2,
  Circle,
  Wallet,
  Plus,
  Trash2,
  Clock,
  Receipt,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { ScheduleCategory } from "@prisma/client";
import {
  previewScheduleConflicts,
  type ConflictCandidate,
} from "@/modules/intelligence/conflictDetector";
import {
  createEventWithPlanAction,
  upsertEventPlanAction,
  addEventExpenseAction,
} from "./actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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

export interface EventGuest {
  name: string;
  status: string;
  rsvp: "CONFIRMED" | "MAYBE" | "DECLINED" | "INVITED";
}

export interface EventChecklistItem {
  item: string;
  done: boolean;
}

export interface EventSubScheduleSlot {
  time: string;
  activity: string;
}

export interface EventPlannerDTO {
  id: string;
  title: string;
  category: string;
  startTime: string;
  locationName: string | null;
  hasPlan: boolean;
  venue: string;
  totalBudget: number | null;
  guests: EventGuest[];
  checklist: EventChecklistItem[];
  subSchedule: EventSubScheduleSlot[];
  expenses: Array<{
    id: string;
    amount: number;
    description: string | null;
    date: string;
  }>;
}

export interface SchedulePreviewDTO {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  locationName: string | null;
  estimatedTravelMinutes: number;
}

interface EventsViewProps {
  events: EventPlannerDTO[];
  scheduleItems: SchedulePreviewDTO[];
  workingHoursStart: string;
  workingHoursEnd: string;
}

const EVENT_CATEGORIES: ScheduleCategory[] = [
  "PARTY",
  "FESTIVAL",
  "BIRTHDAY",
  "MEETING",
  "APPOINTMENT",
  "WORK",
  "CLASS",
  "ERRAND",
  "DEADLINE",
];

function defaultDatetimeLocal(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

const RSVP_CYCLE: EventGuest["rsvp"][] = [
  "INVITED",
  "CONFIRMED",
  "MAYBE",
  "DECLINED",
];

const RSVP_BADGE: Record<EventGuest["rsvp"], string> = {
  CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  MAYBE: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  DECLINED: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  INVITED: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

function EventCard({ event }: { event: EventPlannerDTO }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [venue, setVenue] = useState(event.venue);
  const [budget, setBudget] = useState(
    event.totalBudget !== null ? String(event.totalBudget) : ""
  );
  const [guests, setGuests] = useState<EventGuest[]>(event.guests);
  const [checklist, setChecklist] = useState<EventChecklistItem[]>(
    event.checklist
  );
  const [subSchedule, setSubSchedule] = useState<EventSubScheduleSlot[]>(
    event.subSchedule
  );

  const [newGuestName, setNewGuestName] = useState("");
  const [newTaskText, setNewTaskText] = useState("");
  const [newSlotTime, setNewSlotTime] = useState("20:00");
  const [newSlotActivity, setNewSlotActivity] = useState("");

  const [expDesc, setExpDesc] = useState("");
  const [expAmt, setExpAmt] = useState("");

  function persistPlan(
    nextGuests = guests,
    nextChecklist = checklist,
    nextSubSchedule = subSchedule,
    nextVenue = venue,
    nextBudget = budget
  ) {
    startTransition(async () => {
      await upsertEventPlanAction({
        scheduleItemId: event.id,
        venue: nextVenue || null,
        totalBudget: nextBudget ? Number(nextBudget) : null,
        guestListJson: nextGuests,
        checklistJson: nextChecklist,
        subScheduleJson: nextSubSchedule,
      });
      router.refresh();
    });
  }

  const spentTotal = event.expenses.reduce((s, e) => s + e.amount, 0);
  const budgetNum = budget ? Number(budget) : event.totalBudget ?? 0;
  const budgetPct =
    budgetNum > 0
      ? Math.min(100, Math.round((spentTotal / budgetNum) * 100))
      : 0;

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg text-foreground">{event.title}</CardTitle>
              <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300 text-xs">
                {event.category}
              </Badge>
            </div>
            <CardDescription className="mt-1 flex flex-wrap items-center gap-3">
              <span>
                {new Date(event.startTime).toLocaleString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
              {(venue || event.locationName) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-orange-500 dark:text-orange-400" />
                  {venue || event.locationName}
                </span>
              )}
            </CardDescription>
          </div>

          {!event.hasPlan ? (
            <Button
              size="sm"
              variant="warm"
              disabled={isPending}
              onClick={() =>
                persistPlan([], [], [], event.locationName ?? "", "500")
              }
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Initialize Event Workspace
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Venue name"
                className="h-8 w-52 bg-card border-border text-xs"
              />
              <Input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="Budget ($)"
                className="h-8 w-28 bg-card border-border text-xs"
              />
              <Button
                size="sm"
                variant="secondary"
                className="h-8 text-xs"
                disabled={isPending}
                onClick={() => persistPlan()}
              >
                Save Venue/Budget
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      {event.hasPlan && (
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Guest RSVP Tracker */}
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> Guest RSVP ({guests.length})
              </p>
              <div className="space-y-1.5">
                {guests.map((g, idx) => (
                  <div
                    key={`${g.name}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-foreground truncate">{g.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const nextRsvp =
                            RSVP_CYCLE[
                              (RSVP_CYCLE.indexOf(g.rsvp) + 1) %
                                RSVP_CYCLE.length
                            ];
                          const next = guests.map((item, i) =>
                            i === idx ? { ...item, rsvp: nextRsvp } : item
                          );
                          setGuests(next);
                          persistPlan(next);
                        }}
                      >
                        <Badge
                          variant="outline"
                          className={`text-[10px] cursor-pointer ${
                            RSVP_BADGE[g.rsvp]
                          }`}
                        >
                          {g.rsvp}
                        </Badge>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = guests.filter((_, i) => i !== idx);
                          setGuests(next);
                          persistPlan(next);
                        }}
                        className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <form
                className="flex gap-1.5 pt-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newGuestName.trim()) return;
                  const next: EventGuest[] = [
                    ...guests,
                    {
                      name: newGuestName.trim(),
                      status: "GUEST",
                      rsvp: "INVITED",
                    },
                  ];
                  setGuests(next);
                  setNewGuestName("");
                  persistPlan(next);
                }}
              >
                <Input
                  value={newGuestName}
                  onChange={(e) => setNewGuestName(e.target.value)}
                  placeholder="Add guest..."
                  className="h-7 text-xs bg-card border-border"
                />
                <Button type="submit" size="sm" className="h-7 px-2 text-xs">
                  Add
                </Button>
              </form>
            </div>

            {/* Event Checklist */}
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Checklist ({checklist.filter((c) => c.done).length}/
                {checklist.length})
              </p>
              <div className="space-y-1.5">
                {checklist.map((c, idx) => (
                  <div
                    key={`${c.item}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <button
                      type="button"
                      className="flex items-center gap-2 text-left min-w-0"
                      onClick={() => {
                        const next = checklist.map((item, i) =>
                          i === idx ? { ...item, done: !item.done } : item
                        );
                        setChecklist(next);
                        persistPlan(guests, next);
                      }}
                    >
                      {c.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      )}
                      <span
                        className={`truncate ${
                          c.done ? "line-through text-muted-foreground" : "text-foreground"
                        }`}
                      >
                        {c.item}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = checklist.filter((_, i) => i !== idx);
                        setChecklist(next);
                        persistPlan(guests, next);
                      }}
                      className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <form
                className="flex gap-1.5 pt-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTaskText.trim()) return;
                  const next = [
                    ...checklist,
                    { item: newTaskText.trim(), done: false },
                  ];
                  setChecklist(next);
                  setNewTaskText("");
                  persistPlan(guests, next);
                }}
              >
                <Input
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder="Add checklist item..."
                  className="h-7 text-xs bg-card border-border"
                />
                <Button type="submit" size="sm" variant="success" className="h-7 px-2 text-xs">
                  Add
                </Button>
              </form>
            </div>

            {/* Sub-schedule timeline */}
            <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-700 dark:text-orange-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Sub-Schedule
              </p>
              <div className="space-y-1.5">
                {subSchedule.map((s, idx) => (
                  <div
                    key={`${s.time}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex gap-2 min-w-0">
                      <span className="font-mono text-muted-foreground shrink-0">
                        {s.time}
                      </span>
                      <span className="text-foreground truncate">{s.activity}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = subSchedule.filter((_, i) => i !== idx);
                        setSubSchedule(next);
                        persistPlan(guests, checklist, next);
                      }}
                      className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
              <form
                className="flex gap-1.5 pt-1"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newSlotActivity.trim()) return;
                  const next = [
                    ...subSchedule,
                    {
                      time: newSlotTime.trim() || "19:00",
                      activity: newSlotActivity.trim(),
                    },
                  ];
                  setSubSchedule(next);
                  setNewSlotActivity("");
                  persistPlan(guests, checklist, next);
                }}
              >
                <Input
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="h-7 w-16 text-xs font-mono bg-card border-border"
                />
                <Input
                  value={newSlotActivity}
                  onChange={(e) => setNewSlotActivity(e.target.value)}
                  placeholder="Activity..."
                  className="h-7 text-xs bg-card border-border"
                />
                <Button type="submit" size="sm" variant="warm" className="h-7 px-2 text-xs">
                  Add
                </Button>
              </form>
            </div>
          </div>

          {/* Event-linked Expenses */}
          <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                <Receipt className="h-3.5 w-3.5" /> Event-Linked Expenses
              </p>
              <span className="text-xs text-foreground font-medium flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />$
                {spentTotal.toFixed(2)}
                {budgetNum > 0
                  ? ` / $${budgetNum.toFixed(0)} (${budgetPct}%)`
                  : ""}
              </span>
            </div>

            {budgetNum > 0 && (
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    budgetPct > 90 ? "bg-amber-500" : "bg-emerald-500"
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            )}

            <div className="grid gap-1.5 sm:grid-cols-2">
              {event.expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between text-xs rounded border border-border bg-card px-2.5 py-1.5"
                >
                  <span className="text-muted-foreground truncate">
                    {exp.description ?? "Event expense"}
                  </span>
                  <span className="font-mono font-medium text-foreground shrink-0">
                    ${exp.amount.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <form
              className="flex flex-col sm:flex-row gap-2 pt-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (!expDesc.trim() || !expAmt) return;
                startTransition(async () => {
                  await addEventExpenseAction({
                    scheduleItemId: event.id,
                    amount: Number(expAmt),
                    category: "Events & Social",
                    description: expDesc.trim(),
                  });
                  setExpDesc("");
                  setExpAmt("");
                  router.refresh();
                });
              }}
            >
              <Input
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Log event expense (e.g. Decorations, Catering)..."
                className="h-8 text-xs bg-card border-border flex-1"
              />
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={expAmt}
                onChange={(e) => setExpAmt(e.target.value)}
                placeholder="Amount $"
                className="h-8 w-28 text-xs bg-card border-border"
              />
              <Button
                type="submit"
                size="sm"
                className="h-8 text-xs bg-teal-600 text-white hover:bg-teal-700"
                disabled={isPending}
              >
                Log Expense
              </Button>
            </form>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export function EventsView({
  events,
  scheduleItems,
  workingHoursStart,
  workingHoursEnd,
}: EventsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ScheduleCategory>("PARTY");
  const [startTime, setStartTime] = useState(() => defaultDatetimeLocal(24));
  const [endTime, setEndTime] = useState(() => defaultDatetimeLocal(27));
  const [venue, setVenue] = useState("");
  const [totalBudget, setTotalBudget] = useState("500");
  const [travelMinutes, setTravelMinutes] = useState("20");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const previewConflicts = useMemo(() => {
    if (!createOpen) return [];
    const s = new Date(startTime);
    const e = new Date(endTime);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) {
      return [];
    }
    const existing: ConflictCandidate[] = scheduleItems.map((item) => ({
      id: item.id,
      title: item.title,
      startTime: new Date(item.startTime),
      endTime: new Date(item.endTime),
      locationName: item.locationName,
      estimatedTravelMinutes: item.estimatedTravelMinutes,
    }));
    return previewScheduleConflicts(
      existing,
      {
        title: title.trim() || "New Event",
        startTime: s,
        endTime: e,
        locationName: venue.trim() || null,
        estimatedTravelMinutes: Number(travelMinutes) || 0,
      },
      { workingHoursStart, workingHoursEnd }
    );
  }, [
    createOpen,
    startTime,
    endTime,
    scheduleItems,
    title,
    venue,
    travelMinutes,
    workingHoursStart,
    workingHoursEnd,
  ]);

  function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createEventWithPlanAction({
        title,
        category,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        venue: venue || null,
        totalBudget: totalBudget ? Number(totalBudget) : null,
        estimatedTravelMinutes: Number(travelMinutes) || 0,
        notes: notes || null,
      });
      if (res?.error) {
        setError(res.error);
        return;
      }
      setTitle("");
      setVenue("");
      setNotes("");
      setCreateOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
              <PartyPopper className="h-5 w-5" />
            </span>
            Event Planner
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage venues, guest RSVPs, checklists, run-of-show timelines &amp;
            event-linked expenses
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="warm">
              <Plus className="mr-1.5 h-4 w-4" />
              New Event Plan
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg border-border bg-card text-foreground">
            <DialogHeader>
              <DialogTitle>Create Event Plan</DialogTitle>
              <DialogDescription>
                Schedule a party, festival, birthday, or major meeting with a
                dedicated workspace.
              </DialogDescription>
            </DialogHeader>

            {previewConflicts.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 p-3 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  Conflict Warning ({previewConflicts.length})
                </div>
                {previewConflicts.map((c) => (
                  <p key={c.id} className="text-xs text-amber-800 dark:text-amber-300/90">
                    • {c.message}
                  </p>
                ))}
              </div>
            )}

            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="ev-title">Event Title</Label>
                <Input
                  id="ev-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Winter Rooftop Dinner"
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
                      {EVENT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ev-budget">Budget ($)</Label>
                  <Input
                    id="ev-budget"
                    type="number"
                    min={0}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ev-start">Start Time</Label>
                  <Input
                    id="ev-start"
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ev-end">End Time</Label>
                  <Input
                    id="ev-end"
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ev-venue">Venue / Location</Label>
                  <Input
                    id="ev-venue"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="Skyline Terrace Lounge"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ev-travel">Commute Buffer (min)</Label>
                  <Input
                    id="ev-travel"
                    type="number"
                    min={0}
                    value={travelMinutes}
                    onChange={(e) => setTravelMinutes(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ev-notes">Notes</Label>
                <Textarea
                  id="ev-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <Button type="submit" variant="warm" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Event Workspace
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {events.length === 0 ? (
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="py-12 text-center space-y-3">
            <PartyPopper className="h-10 w-10 text-orange-500 dark:text-orange-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-base font-medium text-foreground">
                No planned events yet
              </p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Create a party, birthday, festival, or major meeting to manage
                venues, guest RSVPs, checklists, run-of-show timelines, and
                event budgets.
              </p>
            </div>
            <Button size="sm" variant="warm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create Your First Event
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      )}
    </div>
  );
}
