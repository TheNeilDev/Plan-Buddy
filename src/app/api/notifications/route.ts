import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { detectScheduleConflicts } from "@/modules/intelligence/conflictDetector";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const windowEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [user, upcomingItems] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { workingHoursStart: true, workingHoursEnd: true },
    }),
    prisma.scheduleItem.findMany({
      where: {
        userId: session.user.id,
        endTime: { gte: now },
        startTime: { lte: windowEnd },
      },
      orderBy: { startTime: "asc" },
      select: {
        id: true,
        title: true,
        category: true,
        startTime: true,
        endTime: true,
        locationName: true,
        estimatedTravelMinutes: true,
        reminderMinutesBefore: true,
      },
    }),
  ]);

  const conflicts = detectScheduleConflicts(upcomingItems, {
    workingHoursStart: user?.workingHoursStart,
    workingHoursEnd: user?.workingHoursEnd,
  });

  const reminders = upcomingItems
    .filter((item) => {
      const minutesUntil = (item.startTime.getTime() - now.getTime()) / 60000;
      return minutesUntil <= Math.max(item.reminderMinutesBefore, 24 * 60);
    })
    .slice(0, 6)
    .map((item) => {
      const minutesUntil = Math.max(
        0,
        Math.round((item.startTime.getTime() - now.getTime()) / 60000)
      );
      const isUrgent = minutesUntil <= item.reminderMinutesBefore;
      return {
        id: `rem-${item.id}`,
        scheduleItemId: item.id,
        title: item.title,
        category: item.category,
        startTime: item.startTime.toISOString(),
        locationName: item.locationName,
        minutesUntil,
        isUrgent,
      };
    });

  return NextResponse.json({
    reminders,
    conflicts,
    totalCount: reminders.length + conflicts.length,
  });
}
