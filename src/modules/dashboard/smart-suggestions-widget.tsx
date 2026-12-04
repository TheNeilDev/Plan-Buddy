"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, Clock, ArrowRight, Loader2 } from "lucide-react";
import type { SmartSlotSuggestion } from "@/modules/intelligence/smartPlanner";
import { autoScheduleTaskAction } from "@/modules/planner/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SmartSuggestionsWidget({
  suggestions,
}: {
  suggestions: SmartSlotSuggestion[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  function scheduleNow(s: SmartSlotSuggestion) {
    setBusyTaskId(s.taskId);
    startTransition(async () => {
      await autoScheduleTaskAction({
        taskId: s.taskId,
        startTime: s.suggestedStart,
        endTime: s.suggestedEnd,
      });
      setBusyTaskId(null);
      router.refresh();
    });
  }

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base text-foreground">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
              <Sparkles className="h-4 w-4" />
            </span>
            Smart Suggestions
          </CardTitle>
          <CardDescription>
            Auto-matched open slots for your highest-priority unscheduled tasks
          </CardDescription>
        </div>
        <Link
          href="/planner"
          className="text-xs font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 hover:underline"
        >
          Open Planner →
        </Link>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {suggestions.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4">
            All open tasks are scheduled.
          </p>
        ) : (
          suggestions.slice(0, 3).map((s) => {
            const start = new Date(s.suggestedStart);
            const busy = isPending && busyTaskId === s.taskId;
            return (
              <div
                key={s.taskId}
                className="rounded-lg border border-border bg-muted/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground truncate">
                      {s.taskTitle}
                    </p>
                    <Badge
                      variant="outline"
                      className="border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300 text-[10px]"
                    >
                      {s.priority}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                    <Clock className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                    {s.dayLabel}{" "}
                    {start.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    ({s.durationMinutes}m)
                  </p>
                </div>

                <Button
                  size="sm"
                  className="h-7 text-xs gap-1 shrink-0 bg-violet-600 text-white hover:bg-violet-700"
                  disabled={busy}
                  onClick={() => scheduleNow(s)}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      Auto-Schedule
                      <ArrowRight className="h-3 w-3" />
                    </>
                  )}
                </Button>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
