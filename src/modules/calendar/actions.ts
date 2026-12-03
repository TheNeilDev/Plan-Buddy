"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ScheduleCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const scheduleUpsertSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "Title is required"),
  category: z.nativeEnum(ScheduleCategory),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  locationName: z.string().trim().optional().nullable(),
  locationAddress: z.string().trim().optional().nullable(),
  estimatedTravelMinutes: z.coerce.number().int().min(0).default(0),
  reminderMinutesBefore: z.coerce.number().int().min(0).default(15),
  notes: z.string().trim().optional().nullable(),
});

function revalidateSchedulePaths() {
  revalidatePath("/");
  revalidatePath("/calendar");
  revalidatePath("/planner");
  revalidatePath("/events");
}

export async function upsertScheduleItemAction(
  input: z.infer<typeof scheduleUpsertSchema>
) {
  const user = await requireUser();
  const parsed = scheduleUpsertSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid schedule input" };
  }

  const startTime = new Date(parsed.data.startTime);
  const endTime = new Date(parsed.data.endTime);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return { error: "Invalid start or end time" };
  }
  if (endTime <= startTime) {
    return { error: "End time must be after start time" };
  }

  const data = {
    title: parsed.data.title,
    category: parsed.data.category,
    startTime,
    endTime,
    locationName: parsed.data.locationName || null,
    locationAddress: parsed.data.locationAddress || null,
    estimatedTravelMinutes: parsed.data.estimatedTravelMinutes,
    reminderMinutesBefore: parsed.data.reminderMinutesBefore,
    notes: parsed.data.notes || null,
  };

  if (parsed.data.id) {
    const existing = await prisma.scheduleItem.findFirst({
      where: { id: parsed.data.id, userId: user.id },
    });
    if (!existing) {
      return { error: "Schedule item not found" };
    }
    const updated = await prisma.scheduleItem.update({
      where: { id: existing.id },
      data,
    });
    revalidateSchedulePaths();
    return { itemId: updated.id };
  }

  const created = await prisma.scheduleItem.create({
    data: {
      userId: user.id,
      ...data,
    },
  });
  revalidateSchedulePaths();
  return { itemId: created.id };
}

export async function moveScheduleItemAction(input: {
  id: string;
  targetDateIso: string;
}) {
  const user = await requireUser();
  const existing = await prisma.scheduleItem.findFirst({
    where: { id: input.id, userId: user.id },
  });
  if (!existing) {
    return { error: "Schedule item not found" };
  }

  const target = new Date(input.targetDateIso);
  if (Number.isNaN(target.getTime())) {
    return { error: "Invalid target date" };
  }

  const durationMs = existing.endTime.getTime() - existing.startTime.getTime();
  const newStart = new Date(target);
  newStart.setHours(
    existing.startTime.getHours(),
    existing.startTime.getMinutes(),
    0,
    0
  );
  const newEnd = new Date(newStart.getTime() + durationMs);

  await prisma.scheduleItem.update({
    where: { id: existing.id },
    data: { startTime: newStart, endTime: newEnd },
  });

  revalidateSchedulePaths();
  return { ok: true };
}

export async function deleteScheduleItemAction(id: string) {
  const user = await requireUser();
  const existing = await prisma.scheduleItem.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return { error: "Schedule item not found" };
  }

  await prisma.scheduleItem.delete({ where: { id: existing.id } });
  revalidateSchedulePaths();
  return { ok: true };
}
