"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  CalendarPlus,
  MapPin,
  Clock,
  Loader2,
  ArrowRight,
} from "lucide-react";
import type { ScheduleConflict } from "@/modules/intelligence/conflictDetector";
import type { SmartSlotSuggestion } from "@/modules/intelligence/smartPlanner";
import type { LocationBatchGroup } from "@/modules/intelligence/locationPlanner";
import { autoScheduleTaskAction, shiftScheduleItemAction } from "./actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface PlannerViewProps {
  workingHoursStart: string;
  workingHoursEnd: string;
  conflicts: ScheduleConflict[];
  suggestions: SmartSlotSuggestion[];
  locationGroups: LocationBatchGroup[];
  geminiBriefing: string | null;
}

export function PlannerView({
  workingHoursStart,
  workingHoursEnd,
  conflicts,
  suggestions,
  locationGroups,
  geminiBriefing,
}: PlannerViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleAutoSchedule(suggestion: SmartSlotSuggestion) {
    setBusyId(suggestion.taskId);
    setStatusMessage(null);
    startTransition(async () => {
      const res = await autoScheduleTaskAction({
        taskId: suggestion.taskId,
        startTime: suggestion.suggestedStart,
        endTime: suggestion.suggestedEnd,
      });
      setBusyId(null);
      if (res?.error) {
        setStatusMessage(res.error);
        return;
      }
      setStatusMessage(`Scheduled "${suggestion.taskTitle}" into ${suggestion.dayLabel}.`);
      router.refresh();
    });
  }

  function handleShift(scheduleItemId: string, shiftMinutes: number) {
    setBusyId(scheduleItemId);
    setStatusMessage(null);
    startTransition(async () => {
      await shiftScheduleItemAction({ scheduleItemId, shiftMinutes });
      setBusyId(null);
      setStatusMessage(`Shifted event by +${shiftMinutes} minutes.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
              <Sparkles className="h-5 w-5" />
            </span>
            Smart Day Planner
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Deterministic conflict engine, open-slot task scheduling &amp;
            location batching ({workingHoursStart}–{workingHoursEnd})
          </p>
        </div>
        {statusMessage && (
          <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 px-3 py-1">
            {statusMessage}
          </Badge>
        )}
      </div>

      {geminiBriefing && (
        <div className="rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-sky-50 dark:border-indigo-500/30 dark:from-indigo-500/15 dark:to-sky-500/10 px-4 py-3 text-sm text-violet-900 dark:text-indigo-200 flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-violet-600 dark:text-indigo-400 shrink-0" />
          <span>{geminiBriefing}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Conflict Resolution Panel */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" />
              </span>
              Conflict Detection ({conflicts.length})
            </CardTitle>
            <CardDescription>
              Overlaps, tight commute gaps &amp; daily over-scheduling alerts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {conflicts.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 dark:text-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/30 rounded-lg px-3 py-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                No conflicts detected in your upcoming schedule.
              </div>
            ) : (
              conflicts.map((conflict) => (
                <div
                  key={conflict.id}
                  className="rounded-lg border border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/10 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {conflict.title}
                    </span>
                    <Badge
                      className={
                        conflict.severity === "HIGH"
                          ? "bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40"
                          : "bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40"
                      }
                    >
                      {conflict.type.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {conflict.message}
                  </p>
                  {conflict.type !== "OVER_SCHEDULED" && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending && busyId === conflict.secondItemId}
                        onClick={() => handleShift(conflict.secondItemId, 30)}
                        className="h-7 text-xs border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-500/20"
                      >
                        Shift &ldquo;{conflict.secondTitle}&rdquo; +30m
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isPending && busyId === conflict.secondItemId}
                        onClick={() => handleShift(conflict.secondItemId, 60)}
                        className="h-7 text-xs border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-500/20"
                      >
                        +1h
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Smart Auto-Schedule Suggestions */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                <CalendarPlus className="h-4 w-4" />
              </span>
              Auto-Schedule Suggestions ({suggestions.length})
            </CardTitle>
            <CardDescription>
              Ranked unscheduled tasks matched to free slots inside working hours
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {suggestions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                All open tasks are already scheduled or no free slots remain in the
                next 7 days.
              </p>
            ) : (
              suggestions.map((sug) => {
                const start = new Date(sug.suggestedStart);
                const end = new Date(sug.suggestedEnd);
                const isBusy = isPending && busyId === sug.taskId;
                return (
                  <div
                    key={sug.taskId}
                    className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {sug.taskTitle}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {sug.reason}
                        </p>
                      </div>
                      <Badge variant="outline" className="border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300 text-[10px]">
                        {sug.mode}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs text-sky-700 dark:text-sky-300 font-medium">
                        <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                        {sug.dayLabel}{" "}
                        {start.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}{" "}
                        –{" "}
                        {end.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1 bg-violet-600 text-white hover:bg-violet-700"
                        disabled={isBusy}
                        onClick={() => handleAutoSchedule(sug)}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            Auto-Schedule into Free Slot
                            <ArrowRight className="h-3 w-3" />
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Location-Based Grouping */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-400">
              <MapPin className="h-4 w-4" />
            </span>
            Location-Based Grouping
          </CardTitle>
          <CardDescription>
            Batch pending tasks and upcoming events by neighborhood or venue to
            reduce commute trips
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {locationGroups.map((group) => (
            <div
              key={group.locationKey}
              className={`rounded-lg border p-3.5 space-y-2 ${
                group.isBatchOpportunity
                  ? "border-cyan-200 bg-cyan-50/70 dark:border-cyan-500/30 dark:bg-cyan-500/10"
                  : "border-border bg-muted/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {group.locationLabel}
                </span>
                {group.isBatchOpportunity && (
                  <Badge className="bg-cyan-100 text-cyan-800 border border-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/30 text-[10px]">
                    Batch ({group.totalItems})
                  </Badge>
                )}
              </div>
              <div className="space-y-1 text-xs">
                {group.events.map((ev) => (
                  <p key={ev.id} className="text-foreground truncate">
                    • [Event] {ev.title}
                  </p>
                ))}
                {group.tasks.map((t) => (
                  <p key={t.id} className="text-muted-foreground truncate">
                    • [Task] {t.title}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
