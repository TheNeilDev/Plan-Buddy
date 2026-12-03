"use server";

import { revalidatePath } from "next/cache";
import { ScheduleCategory } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const createEventWithPlanSchema = z.object({
  title: z.string().trim().min(1, "Event title is required"),
  category: z.nativeEnum(ScheduleCategory).default(ScheduleCategory.PARTY),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  venue: z.string().trim().optional().nullable(),
  totalBudget: z.coerce.number().min(0).optional().nullable(),
  estimatedTravelMinutes: z.coerce.number().int().min(0).default(15),
  notes: z.string().trim().optional().nullable(),
});

export async function createEventWithPlanAction(
  input: z.infer<typeof createEventWithPlanSchema>
) {
  const user = await requireUser();
  const parsed = createEventWithPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid event input" };
  }

  const startTime = new Date(parsed.data.startTime);
  const endTime = new Date(parsed.data.endTime);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return { error: "Invalid start or end time" };
  }
  if (endTime <= startTime) {
    return { error: "End time must be after start time" };
  }

  await prisma.$transaction(async (tx) => {
    const scheduleItem = await tx.scheduleItem.create({
      data: {
        userId: user.id,
        title: parsed.data.title,
        category: parsed.data.category,
        startTime,
        endTime,
        locationName: parsed.data.venue || null,
        estimatedTravelMinutes: parsed.data.estimatedTravelMinutes,
        notes: parsed.data.notes || null,
        reminderMinutesBefore: 30,
      },
    });

    await tx.eventPlan.create({
      data: {
        scheduleItemId: scheduleItem.id,
        venue: parsed.data.venue || null,
        totalBudget: parsed.data.totalBudget ?? null,
        guestListJson: [],
        checklistJson: [],
        subScheduleJson: [],
      },
    });
  });

  revalidatePath("/events");
  revalidatePath("/calendar");
  revalidatePath("/planner");
  revalidatePath("/");
  return { ok: true };
}

const guestSchema = z.object({
  name: z.string().trim().min(1),
  status: z.string().default("GUEST"),
  rsvp: z.enum(["CONFIRMED", "MAYBE", "DECLINED", "INVITED"]).default("INVITED"),
});

const checklistSchema = z.object({
  item: z.string().trim().min(1),
  done: z.boolean().default(false),
});

const subScheduleSchema = z.object({
  time: z.string().trim().min(1),
  activity: z.string().trim().min(1),
});

const eventPlanSchema = z.object({
  scheduleItemId: z.string().min(1),
  venue: z.string().trim().optional().nullable(),
  totalBudget: z.coerce.number().min(0).optional().nullable(),
  guestListJson: z.array(guestSchema),
  checklistJson: z.array(checklistSchema),
  subScheduleJson: z.array(subScheduleSchema),
});

export async function upsertEventPlanAction(
  input: z.infer<typeof eventPlanSchema>
) {
  const user = await requireUser();
  const parsed = eventPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid event plan" };
  }

  const scheduleItem = await prisma.scheduleItem.findFirst({
    where: { id: parsed.data.scheduleItemId, userId: user.id },
  });
  if (!scheduleItem) {
    return { error: "Schedule event not found" };
  }

  await prisma.eventPlan.upsert({
    where: { scheduleItemId: scheduleItem.id },
    create: {
      scheduleItemId: scheduleItem.id,
      venue: parsed.data.venue || scheduleItem.locationName || null,
      totalBudget: parsed.data.totalBudget ?? null,
      guestListJson: parsed.data.guestListJson,
      checklistJson: parsed.data.checklistJson,
      subScheduleJson: parsed.data.subScheduleJson,
    },
    update: {
      venue: parsed.data.venue || null,
      totalBudget: parsed.data.totalBudget ?? null,
      guestListJson: parsed.data.guestListJson,
      checklistJson: parsed.data.checklistJson,
      subScheduleJson: parsed.data.subScheduleJson,
    },
  });

  revalidatePath("/events");
  revalidatePath("/");
  return { ok: true };
}

const eventExpenseSchema = z.object({
  scheduleItemId: z.string().min(1),
  amount: z.coerce.number().positive("Amount must be positive"),
  category: z.string().trim().min(1).default("Events & Social"),
  description: z.string().trim().min(1, "Description is required"),
});

export async function addEventExpenseAction(
  input: z.infer<typeof eventExpenseSchema>
) {
  const user = await requireUser();
  const parsed = eventExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid expense" };
  }

  const scheduleItem = await prisma.scheduleItem.findFirst({
    where: { id: parsed.data.scheduleItemId, userId: user.id },
  });
  if (!scheduleItem) {
    return { error: "Schedule event not found" };
  }

  await prisma.expense.create({
    data: {
      userId: user.id,
      amount: parsed.data.amount,
      category: parsed.data.category,
      description: parsed.data.description,
      date: new Date(),
      scheduleItemId: scheduleItem.id,
    },
  });

  revalidatePath("/events");
  revalidatePath("/finance");
  revalidatePath("/");
  return { ok: true };
}
