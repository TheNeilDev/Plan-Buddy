"use server";

import { revalidatePath } from "next/cache";
import { ScheduleCategory } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const autoScheduleSchema = z.object({
  taskId: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
});

export async function autoScheduleTaskAction(
  input: z.infer<typeof autoScheduleSchema>
) {
  const user = await requireUser();
  const parsed = autoScheduleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid auto-schedule payload" };
  }

  const task = await prisma.task.findFirst({
    where: { id: parsed.data.taskId, userId: user.id },
  });
  if (!task) {
    return { error: "Task not found" };
  }

  const startTime = new Date(parsed.data.startTime);
  const endTime = new Date(parsed.data.endTime);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()) || endTime <= startTime) {
    return { error: "Invalid schedule time range" };
  }

  const category =
    task.mode === "WORK"
      ? ScheduleCategory.WORK
      : task.mode === "STUDY"
        ? ScheduleCategory.CLASS
        : ScheduleCategory.ERRAND;

  await prisma.$transaction(async (tx) => {
    const scheduleItem = await tx.scheduleItem.create({
      data: {
        userId: user.id,
        title: task.title,
        category,
        startTime,
        endTime,
        locationName: task.locationName,
        estimatedTravelMinutes: task.locationName ? 15 : 0,
        notes: task.description ?? "Auto-scheduled by Smart Day Planner",
        reminderMinutesBefore: 15,
      },
    });

    await tx.task.update({
      where: { id: task.id },
      data: {
        scheduleItemId: scheduleItem.id,
        status: task.status === "TODO" ? "IN_PROGRESS" : task.status,
      },
    });
  });

  revalidatePath("/");
  revalidatePath("/planner");
  revalidatePath("/calendar");
  revalidatePath("/tasks");

  return { ok: true };
}

export async function shiftScheduleItemAction(input: {
  scheduleItemId: string;
  shiftMinutes: number;
}) {
  const user = await requireUser();
  const item = await prisma.scheduleItem.findFirst({
    where: { id: input.scheduleItemId, userId: user.id },
  });
  if (!item) {
    return { error: "Schedule item not found" };
  }

  const deltaMs = input.shiftMinutes * 60000;
  await prisma.scheduleItem.update({
    where: { id: item.id },
    data: {
      startTime: new Date(item.startTime.getTime() + deltaMs),
      endTime: new Date(item.endTime.getTime() + deltaMs),
    },
  });

  revalidatePath("/");
  revalidatePath("/planner");
  revalidatePath("/calendar");
  return { ok: true };
}
