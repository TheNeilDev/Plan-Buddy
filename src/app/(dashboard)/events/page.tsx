import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  EventsView,
  type EventPlannerDTO,
  type EventGuest,
  type EventChecklistItem,
  type EventSubScheduleSlot,
  type SchedulePreviewDTO,
} from "@/modules/events/events-view";

async function EventsContent() {
  const user = await requireUser();
  const [events, allSchedule] = await Promise.all([
    prisma.scheduleItem.findMany({
      where: {
        userId: user.id,
        OR: [
          { eventPlan: { isNot: null } },
          { category: { in: ["PARTY", "FESTIVAL", "BIRTHDAY", "MEETING"] } },
        ],
      },
      include: {
        eventPlan: true,
        expenses: { orderBy: { date: "desc" } },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.scheduleItem.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        title: true,
        startTime: true,
        endTime: true,
        locationName: true,
        estimatedTravelMinutes: true,
      },
      orderBy: { startTime: "asc" },
    }),
  ]);

  const dtos: EventPlannerDTO[] = events.map((evt) => {
    const plan = evt.eventPlan;
    const guests = Array.isArray(plan?.guestListJson)
      ? (plan.guestListJson as unknown as EventGuest[]).map((g) => ({
          name: g.name,
          status: g.status ?? "GUEST",
          rsvp: (g.rsvp as EventGuest["rsvp"]) ?? "INVITED",
        }))
      : [];
    const checklist = Array.isArray(plan?.checklistJson)
      ? (plan.checklistJson as unknown as EventChecklistItem[])
      : [];
    const subSchedule = Array.isArray(plan?.subScheduleJson)
      ? (plan.subScheduleJson as unknown as EventSubScheduleSlot[])
      : [];

    return {
      id: evt.id,
      title: evt.title,
      category: evt.category,
      startTime: evt.startTime.toISOString(),
      locationName: evt.locationName,
      hasPlan: Boolean(plan),
      venue: plan?.venue ?? evt.locationName ?? "",
      totalBudget: plan?.totalBudget ? Number(plan.totalBudget) : null,
      guests,
      checklist,
      subSchedule,
      expenses: evt.expenses.map((e) => ({
        id: e.id,
        amount: Number(e.amount),
        description: e.description,
        date: e.date.toISOString(),
      })),
    };
  });

  const scheduleItems: SchedulePreviewDTO[] = allSchedule.map((s) => ({
    id: s.id,
    title: s.title,
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    locationName: s.locationName,
    estimatedTravelMinutes: s.estimatedTravelMinutes,
  }));

  return (
    <EventsView
      events={dtos}
      scheduleItems={scheduleItems}
      workingHoursStart={user.workingHoursStart}
      workingHoursEnd={user.workingHoursEnd}
    />
  );
}

export default function EventsPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading event planner...</div>
      }
    >
      <EventsContent />
    </Suspense>
  );
}
