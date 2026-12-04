import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { BADGE_CATALOG } from "@/modules/goals/achievements";
import {
  GoalsView,
  type GoalDTO,
  type HabitDTO,
  type UnlockedAchievementDTO,
} from "@/modules/goals/goals-view";

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function GoalsContent() {
  const user = await requireUser();
  const [goals, habits, achievements] = await Promise.all([
    prisma.goal.findMany({
      where: { userId: user.id },
      include: { milestones: { orderBy: { createdAt: "asc" } } },
      orderBy: { targetDate: "asc" },
    }),
    prisma.habit.findMany({
      where: { userId: user.id },
      include: { logs: { where: { completed: true } } },
      orderBy: { currentStreak: "desc" },
    }),
    prisma.achievement.findMany({
      where: { userId: user.id },
      orderBy: { unlockedAt: "desc" },
    }),
  ]);

  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return {
      key: toDayKey(d),
      label: d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2),
      dayNum: d.getDate(),
    };
  });

  const goalDtos: GoalDTO[] = goals.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    targetDate: g.targetDate ? g.targetDate.toISOString() : null,
    status: g.status,
    milestones: g.milestones.map((m) => ({
      id: m.id,
      title: m.title,
      isCompleted: m.isCompleted,
    })),
  }));

  const habitDtos: HabitDTO[] = habits.map((h) => ({
    id: h.id,
    name: h.name,
    category: h.category,
    targetFrequency: h.targetFrequency,
    currentStreak: h.currentStreak,
    bestStreak: h.bestStreak,
    completedDayKeys: h.logs.map((l) => toDayKey(l.date)),
  }));

  const achDtos: UnlockedAchievementDTO[] = achievements.map((a) => ({
    id: a.id,
    code: a.code,
    title: a.title,
    description: a.description,
    unlockedAt: a.unlockedAt.toISOString(),
  }));

  return (
    <GoalsView
      goals={goalDtos}
      habits={habitDtos}
      last7Days={last7Days}
      unlockedAchievements={achDtos}
      badgeCatalog={BADGE_CATALOG}
    />
  );
}

export default function GoalsPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">
          Loading goals &amp; habits...
        </div>
      }
    >
      <GoalsContent />
    </Suspense>
  );
}
