"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2, AlertTriangle } from "lucide-react";
import { previewScheduleConflicts } from "@/modules/intelligence/conflictDetector";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export type QuickCreateTab = "schedule" | "task" | "expense" | "journal";

interface QuickCreateModalProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  tab?: QuickCreateTab;
  onTabChange?: (tab: QuickCreateTab) => void;
}

function defaultLocalDatetime(offsetHours = 1) {
  const d = new Date(Date.now() + offsetHours * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function QuickCreateModal({
  open: controlledOpen,
  onOpenChange,
  tab: controlledTab,
  onTabChange,
}: QuickCreateModalProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const [internalTab, setInternalTab] = useState<QuickCreateTab>("task");
  const tab = controlledTab ?? internalTab;
  const setTab = onTabChange ?? setInternalTab;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Schedule state
  const [schedTitle, setSchedTitle] = useState("");
  const [schedCategory, setSchedCategory] = useState("MEETING");
  const [schedStart, setSchedStart] = useState(() => defaultLocalDatetime(1));
  const [schedEnd, setSchedEnd] = useState(() => defaultLocalDatetime(2));
  const [schedLocation, setSchedLocation] = useState("");
  const [schedTravel, setSchedTravel] = useState("15");

  // Task state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskPriority, setTaskPriority] = useState("MEDIUM");
  const [taskMode, setTaskMode] = useState("GENERAL");
  const [taskDuration, setTaskDuration] = useState("30");
  const [taskNotes, setTaskNotes] = useState("");

  // Expense state
  const [expAmount, setExpAmount] = useState("");
  const [expCategory, setExpCategory] = useState("Food & Dining");
  const [expDate, setExpDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expDesc, setExpDesc] = useState("");

  // Journal state
  const [journalTitle, setJournalTitle] = useState("");
  const [journalMood, setJournalMood] = useState("4");
  const [journalMoodLabel, setJournalMoodLabel] = useState("Focused");
  const [journalContent, setJournalContent] = useState("");

  // Live schedule preview data
  const [existingSchedule, setExistingSchedule] = useState<
    Array<{
      id: string;
      title: string;
      startTime: string;
      endTime: string;
      locationName: string | null;
      estimatedTravelMinutes: number;
    }>
  >([]);
  const [workHours, setWorkHours] = useState({ start: "09:00", end: "18:00" });

  useEffect(() => {
    if (!open || tab !== "schedule") return;
    let active = true;
    fetch("/api/schedule", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setExistingSchedule(data.items ?? []);
        setWorkHours({
          start: data.workingHoursStart ?? "09:00",
          end: data.workingHoursEnd ?? "18:00",
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, tab]);

  const schedulePreviewConflicts = useMemo(() => {
    if (!open || tab !== "schedule") return [];
    const s = new Date(schedStart);
    const e = new Date(schedEnd);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) {
      return [];
    }
    return previewScheduleConflicts(
      existingSchedule.map((item) => ({
        ...item,
        startTime: new Date(item.startTime),
        endTime: new Date(item.endTime),
      })),
      {
        title: schedTitle.trim() || "New Event",
        startTime: s,
        endTime: e,
        locationName: schedLocation.trim() || null,
        estimatedTravelMinutes: Number(schedTravel) || 0,
      },
      {
        workingHoursStart: workHours.start,
        workingHoursEnd: workHours.end,
      }
    );
  }, [
    open,
    tab,
    schedStart,
    schedEnd,
    schedTitle,
    schedLocation,
    schedTravel,
    existingSchedule,
    workHours,
  ]);

  async function submitPayload(payload: Record<string, unknown>) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/quick-create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create item");
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
      setOpen(false);
      setSchedTitle("");
      setTaskTitle("");
      setTaskNotes("");
      setExpAmount("");
      setExpDesc("");
      setJournalTitle("");
      setJournalContent("");
      router.refresh();
    } catch {
      setError("Network error while saving");
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Quick Create</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg border-zinc-800 bg-zinc-950 text-zinc-100">
        <DialogHeader>
          <DialogTitle>Quick Create</DialogTitle>
          <DialogDescription>
            Capture a schedule block, task, expense, or journal entry from anywhere.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as QuickCreateTab)}>
          <TabsList className="grid w-full grid-cols-4 bg-zinc-900">
            <TabsTrigger value="task">Task</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="journal">Journal</TabsTrigger>
          </TabsList>

          <TabsContent value="task" className="mt-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitPayload({
                  type: "task",
                  title: taskTitle,
                  priority: taskPriority,
                  mode: taskMode,
                  estimatedDurationMinutes: Number(taskDuration) || undefined,
                  description: taskNotes,
                });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="qc-task-title">Task Title</Label>
                <Input
                  id="qc-task-title"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Review Q4 sprint milestones"
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select value={taskPriority} onValueChange={setTaskPriority}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Mode</Label>
                  <Select value={taskMode} onValueChange={setTaskMode}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      <SelectItem value="GENERAL">General</SelectItem>
                      <SelectItem value="WORK">Work</SelectItem>
                      <SelectItem value="STUDY">Study</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qc-task-dur">Est. Min</Label>
                  <Input
                    id="qc-task-dur"
                    type="number"
                    min={5}
                    value={taskDuration}
                    onChange={(e) => setTaskDuration(e.target.value)}
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qc-task-notes">Notes</Label>
                <Textarea
                  id="qc-task-notes"
                  value={taskNotes}
                  onChange={(e) => setTaskNotes(e.target.value)}
                  rows={2}
                  placeholder="Optional details..."
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Task
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="schedule" className="mt-4">
            {schedulePreviewConflicts.length > 0 && (
              <div className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  Conflict Warning ({schedulePreviewConflicts.length})
                </div>
                {schedulePreviewConflicts.map((c) => (
                  <p key={c.id} className="text-[11px] text-amber-300/90">
                    • {c.message}
                  </p>
                ))}
              </div>
            )}
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitPayload({
                  type: "schedule",
                  title: schedTitle,
                  category: schedCategory,
                  startTime: new Date(schedStart).toISOString(),
                  endTime: new Date(schedEnd).toISOString(),
                  locationName: schedLocation,
                  estimatedTravelMinutes: Number(schedTravel) || 0,
                });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="qc-sched-title">Event Title</Label>
                <Input
                  id="qc-sched-title"
                  value={schedTitle}
                  onChange={(e) => setSchedTitle(e.target.value)}
                  placeholder="Product sync or doctor appointment"
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={schedCategory} onValueChange={setSchedCategory}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      <SelectItem value="APPOINTMENT">Appointment</SelectItem>
                      <SelectItem value="CLASS">Class</SelectItem>
                      <SelectItem value="WORK">Work</SelectItem>
                      <SelectItem value="ERRAND">Errand</SelectItem>
                      <SelectItem value="BIRTHDAY">Birthday</SelectItem>
                      <SelectItem value="MEETING">Meeting</SelectItem>
                      <SelectItem value="PARTY">Party</SelectItem>
                      <SelectItem value="FESTIVAL">Festival</SelectItem>
                      <SelectItem value="DEADLINE">Deadline</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qc-sched-travel">Commute (min)</Label>
                  <Input
                    id="qc-sched-travel"
                    type="number"
                    min={0}
                    value={schedTravel}
                    onChange={(e) => setSchedTravel(e.target.value)}
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qc-sched-start">Start</Label>
                  <Input
                    id="qc-sched-start"
                    type="datetime-local"
                    value={schedStart}
                    onChange={(e) => setSchedStart(e.target.value)}
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qc-sched-end">End</Label>
                  <Input
                    id="qc-sched-end"
                    type="datetime-local"
                    value={schedEnd}
                    onChange={(e) => setSchedEnd(e.target.value)}
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qc-sched-loc">Location</Label>
                <Input
                  id="qc-sched-loc"
                  value={schedLocation}
                  onChange={(e) => setSchedLocation(e.target.value)}
                  placeholder="HQ Studio B / Downtown"
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add to Schedule
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="expense" className="mt-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitPayload({
                  type: "expense",
                  amount: Number(expAmount),
                  category: expCategory,
                  date: new Date(expDate).toISOString(),
                  description: expDesc,
                });
              }}
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="qc-exp-amt">Amount ($)</Label>
                  <Input
                    id="qc-exp-amt"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="24.50"
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qc-exp-date">Date</Label>
                  <Input
                    id="qc-exp-date"
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={expCategory} onValueChange={setExpCategory}>
                  <SelectTrigger className="bg-zinc-900 border-zinc-800">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-950 border-zinc-800">
                    <SelectItem value="Food & Dining">Food &amp; Dining</SelectItem>
                    <SelectItem value="Transport">Transport</SelectItem>
                    <SelectItem value="Events & Social">Events &amp; Social</SelectItem>
                    <SelectItem value="Learning">Learning</SelectItem>
                    <SelectItem value="Errands & Home">Errands &amp; Home</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qc-exp-desc">Description</Label>
                <Input
                  id="qc-exp-desc"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Coffee & lunch"
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Log Expense
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="journal" className="mt-4">
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                submitPayload({
                  type: "journal",
                  title: journalTitle,
                  moodScore: Number(journalMood),
                  moodLabel: journalMoodLabel,
                  content: journalContent,
                });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="qc-journal-title">Title</Label>
                <Input
                  id="qc-journal-title"
                  value={journalTitle}
                  onChange={(e) => setJournalTitle(e.target.value)}
                  placeholder="Evening reflection"
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label>Mood Score (1–5)</Label>
                  <Select value={journalMood} onValueChange={setJournalMood}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      <SelectItem value="1">1 — Drained</SelectItem>
                      <SelectItem value="2">2 — Low</SelectItem>
                      <SelectItem value="3">3 — Neutral</SelectItem>
                      <SelectItem value="4">4 — Good</SelectItem>
                      <SelectItem value="5">5 — Energized</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qc-journal-label">Mood Tag</Label>
                  <Input
                    id="qc-journal-label"
                    value={journalMoodLabel}
                    onChange={(e) => setJournalMoodLabel(e.target.value)}
                    placeholder="Focused"
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qc-journal-body">Reflection</Label>
                <Textarea
                  id="qc-journal-body"
                  value={journalContent}
                  onChange={(e) => setJournalContent(e.target.value)}
                  rows={3}
                  placeholder="What went well today?"
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Entry
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
