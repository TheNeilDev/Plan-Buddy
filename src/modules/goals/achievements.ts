import { prisma } from "@/lib/prisma";

export interface BadgeDefinition {
  code: string;
  title: string;
  description: string;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    code: "FIRST_WEEK_LOGGED",
    title: "Life OS Architect",
    description: "Initialized your complete schedule, goals, habits, and finance workspace.",
  },
  {
    code: "MILESTONE_HUNTER",
    title: "Milestone Hunter",
    description: "Completed your first goal milestones ahead of target date.",
  },
  {
    code: "GOAL_CRUSHER",
    title: "Goal Crusher",
    description: "Completed 100% of milestones for a tracked goal.",
  },
  {
    code: "STREAK_7_DAYS",
    title: "Consistency Engine",
    description: "Maintained a 7+ day habit streak.",
  },
  {
    code: "STREAK_14_DAYS",
    title: "Unstoppable Streak",
    description: "Hit a 14+ day best streak on a daily habit.",
  },
  {
    code: "HABIT_BUILDER",
    title: "Routine Architect",
    description: "Actively tracking 4 or more daily habits.",
  },
  {
    code: "BUDGET_TRACKER",
    title: "Finance Steward",
    description: "Logged 5 or more expenses against your monthly budgets.",
  },
];

export async function evaluateAndUnlockAchievements(userId: string) {
  const [completedMilestones, goals, habits, expenseCount] = await Promise.all([
    prisma.milestone.count({
      where: { goal: { userId }, isCompleted: true },
    }),
    prisma.goal.findMany({
      where: { userId },
      include: { milestones: true },
    }),
    prisma.habit.findMany({
      where: { userId },
      select: { bestStreak: true, currentStreak: true },
    }),
    prisma.expense.count({ where: { userId } }),
  ]);

  const hasCompletedGoal = goals.some(
    (g) =>
      g.status === "COMPLETED" ||
      (g.milestones.length > 0 && g.milestones.every((m) => m.isCompleted))
  );
  const maxStreak = habits.reduce(
    (max, h) => Math.max(max, h.bestStreak, h.currentStreak),
    0
  );

  const earnedCodes: string[] = [];
  if (completedMilestones >= 1) earnedCodes.push("MILESTONE_HUNTER");
  if (hasCompletedGoal) earnedCodes.push("GOAL_CRUSHER");
  if (maxStreak >= 7) earnedCodes.push("STREAK_7_DAYS");
  if (maxStreak >= 14) earnedCodes.push("STREAK_14_DAYS");
  if (habits.length >= 4) earnedCodes.push("HABIT_BUILDER");
  if (expenseCount >= 5) earnedCodes.push("BUDGET_TRACKER");

  for (const code of earnedCodes) {
    const def = BADGE_CATALOG.find((b) => b.code === code);
    if (!def) continue;
    await prisma.achievement.upsert({
      where: { userId_code: { userId, code: def.code } },
      create: {
        userId,
        code: def.code,
        title: def.title,
        description: def.description,
      },
      update: {},
    });
  }
}
