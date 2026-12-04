import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { detectScheduleConflicts } from "@/modules/intelligence/conflictDetector";
import {
  generateSmartSuggestions,
  getOptionalGeminiBriefing,
} from "@/modules/intelligence/smartPlanner";
import { groupItemsByLocation } from "@/modules/intelligence/locationPlanner";
import { PlannerView } from "@/modules/planner/planner-view";

async function PlannerContent() {
  const user = await requireUser();
  const now = new Date();

  const [upcomingItems, tasks] = await Promise.all([
    prisma.scheduleItem.findMany({
      where: { userId: user.id, endTime: { gte: now } },
      orderBy: { startTime: "asc" },
    }),
    prisma.task.findMany({
      where: { userId: user.id, status: { not: "DONE" } },
      orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    }),
  ]);

  const conflicts = detectScheduleConflicts(upcomingItems, {
    workingHoursStart: user.workingHoursStart,
    workingHoursEnd: user.workingHoursEnd,
  });

  const suggestions = generateSmartSuggestions({
    tasks,
    scheduleItems: upcomingItems,
    workingHoursStart: user.workingHoursStart,
    workingHoursEnd: user.workingHoursEnd,
    now,
  });

  const locationGroups = groupItemsByLocation(tasks, upcomingItems);
  const geminiBriefing = await getOptionalGeminiBriefing({
    conflictCount: conflicts.length,
    topSuggestion: suggestions[0],
    openTaskCount: tasks.length,
  });

  return (
    <PlannerView
      workingHoursStart={user.workingHoursStart}
      workingHoursEnd={user.workingHoursEnd}
      conflicts={conflicts}
      suggestions={suggestions}
      locationGroups={locationGroups}
      geminiBriefing={geminiBriefing}
    />
  );
}

export default function PlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading smart planner...</div>
      }
    >
      <PlannerContent />
    </Suspense>
  );
}
