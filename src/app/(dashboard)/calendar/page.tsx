import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { detectScheduleConflicts } from "@/modules/intelligence/conflictDetector";
import { CalendarView, type CalendarEventDTO } from "@/modules/calendar/calendar-view";

async function CalendarContent() {
  const user = await requireUser();
  const items = await prisma.scheduleItem.findMany({
    where: { userId: user.id },
    include: { contacts: { select: { name: true } } },
    orderBy: { startTime: "asc" },
  });

  const conflicts = detectScheduleConflicts(items, {
    workingHoursStart: user.workingHoursStart,
    workingHoursEnd: user.workingHoursEnd,
  });

  const events: CalendarEventDTO[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    startTime: item.startTime.toISOString(),
    endTime: item.endTime.toISOString(),
    locationName: item.locationName,
    locationAddress: item.locationAddress,
    estimatedTravelMinutes: item.estimatedTravelMinutes,
    reminderMinutesBefore: item.reminderMinutesBefore,
    notes: item.notes,
    contactNames: item.contacts.map((c) => c.name),
  }));

  return (
    <CalendarView
      events={events}
      conflicts={conflicts}
      workingHoursStart={user.workingHoursStart}
      workingHoursEnd={user.workingHoursEnd}
    />
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading calendar...</div>
      }
    >
      <CalendarContent />
    </Suspense>
  );
}
