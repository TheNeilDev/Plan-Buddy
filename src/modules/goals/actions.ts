"use server";

import { revalidatePath } from "next/cache";
import { GoalStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { evaluateAndUnlockAchievements } from "./achievements";

const createGoalSchema = z.object({
  title: z.string().trim().min(1, "Goal title is required"),
  category: z.string().trim().min(1, "Category is required"),
  targetDate: z.string().optional().nullable(),
  milestonesText: z.string().optional(),
});

function revalidateGoalPaths() {
  revalidatePath("/");
  revalidatePath("/goals");
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function createGoalAction(input: z.infer<typeof createGoalSchema>) {
  const user = await requireUser();
  const parsed = createGoalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid goal" };
  }

  const milestoneTitles = (parsed.data.milestonesText ?? "")
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

  await prisma.goal.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      category: parsed.data.category,
      targetDate: parsed.data.targetDate
        ? new Date(parsed.data.targetDate)
        : null,
      milestones: milestoneTitles.length
        ? {
            create: milestoneTitles.map((title) => ({
              title,
              isCompleted: false,
            })),
          }
        : undefined,
    },
  });

  revalidateGoalPaths();
  return { ok: true };
}

export async function addMilestoneAction(input: {
  goalId: string;
  title: string;
}) {
  const user = await requireUser();
  const title = input.title.trim();
  if (!title) return { error: "Milestone title is required" };

  const goal = await prisma.goal.findFirst({
    where: { id: input.goalId, userId: user.id },
  });
  if (!goal) return { error: "Goal not found" };

  await prisma.milestone.create({
    data: {
      goalId: goal.id,
      title,
    },
  });

  if (goal.status === GoalStatus.COMPLETED) {
    await prisma.goal.update({
      where: { id: goal.id },
      data: { status: GoalStatus.ACTIVE },
    });
  }

  revalidateGoalPaths();
  return { ok: true };
}

export async function toggleMilestoneAction(milestoneId: string) {
  const user = await requireUser();
  const milestone = await prisma.milestone.findFirst({
    where: { id: milestoneId, goal: { userId: user.id } },
    include: { goal: { include: { milestones: true } } },
  });
  if (!milestone) return { error: "Milestone not found" };

  const nextCompleted = !milestone.isCompleted;
  await prisma.milestone.update({
    where: { id: milestone.id },
    data: { isCompleted: nextCompleted },
  });

  const allDone = milestone.goal.milestones.every((m) =>
    m.id === milestone.id ? nextCompleted : m.isCompleted
  );

  await prisma.goal.update({
    where: { id: milestone.goalId },
    data: {
      status: allDone ? GoalStatus.COMPLETED : GoalStatus.ACTIVE,
    },
  });

  await evaluateAndUnlockAchievements(user.id);
  revalidateGoalPaths();
  return { ok: true };
}

const createHabitSchema = z.object({
  name: z.string().trim().min(1, "Habit name is required"),
  category: z.string().trim().min(1, "Category is required"),
  targetFrequency: z.string().trim().default("DAILY"),
});

export async function createHabitAction(
  input: z.infer<typeof createHabitSchema>
) {
  const user = await requireUser();
  const parsed = createHabitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid habit" };
  }

  await prisma.habit.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      targetFrequency: parsed.data.targetFrequency,
    },
  });

  await evaluateAndUnlockAchievements(user.id);
  revalidateGoalPaths();
  return { ok: true };
}

export async function toggleHabitLogAction(input: {
  habitId: string;
  dayKey: string;
}) {
  const user = await requireUser();
  const habit = await prisma.habit.findFirst({
    where: { id: input.habitId, userId: user.id },
    include: { logs: { orderBy: { date: "asc" } } },
  });
  if (!habit) return { error: "Habit not found" };

  const existing = habit.logs.find((l) => toDayKey(l.date) === input.dayKey);

  if (existing) {
    await prisma.habitLog.update({
      where: { id: existing.id },
      data: { completed: !existing.completed },
    });
  } else {
    const [y, m, d] = input.dayKey.split("-").map(Number);
    const localMidnight = new Date(y, m - 1, d, 0, 0, 0, 0);
    await prisma.habitLog.create({
      data: {
        habitId: habit.id,
        date: localMidnight,
        completed: true,
      },
    });
  }

  // Recalculate currentStreak & bestStreak from all logs
  const updatedLogs = await prisma.habitLog.findMany({
    where: { habitId: habit.id, completed: true },
    orderBy: { date: "asc" },
  });
  const completedKeys = new Set(updatedLogs.map((l) => toDayKey(l.date)));

  // Current streak ending today (or yesterday if today not yet logged)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cursor = new Date(today);
  if (!completedKeys.has(toDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let currentStreak = 0;
  while (completedKeys.has(toDayKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Best streak across history
  const sortedKeys = Array.from(completedKeys).sort();
  let bestStreak = habit.bestStreak;
  let running = 0;
  let prevTime: number | null = null;
  for (const key of sortedKeys) {
    const [y, m, d] = key.split("-").map(Number);
    const t = new Date(y, m - 1, d).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevTime = t;
  }
  bestStreak = Math.max(bestStreak, currentStreak);

  await prisma.habit.update({
    where: { id: habit.id },
    data: { currentStreak, bestStreak },
  });

  await evaluateAndUnlockAchievements(user.id);
  revalidateGoalPaths();
  return { ok: true, currentStreak, bestStreak };
}
