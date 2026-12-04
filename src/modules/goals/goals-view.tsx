"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Target,
  Flame,
  CheckCircle2,
  Circle,
  Trophy,
  Plus,
  Lock,
  Check,
  Loader2,
} from "lucide-react";
import {
  createGoalAction,
  addMilestoneAction,
  toggleMilestoneAction,
  createHabitAction,
  toggleHabitLogAction,
} from "./actions";
import type { BadgeDefinition } from "./achievements";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export interface GoalDTO {
  id: string;
  title: string;
  category: string;
  targetDate: string | null;
  status: string;
  milestones: Array<{
    id: string;
    title: string;
    isCompleted: boolean;
  }>;
}

export interface HabitDTO {
  id: string;
  name: string;
  category: string;
  targetFrequency: string;
  currentStreak: number;
  bestStreak: number;
  completedDayKeys: string[];
}

export interface UnlockedAchievementDTO {
  id: string;
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
}

interface GoalsViewProps {
  goals: GoalDTO[];
  habits: HabitDTO[];
  last7Days: Array<{ key: string; label: string; dayNum: number }>;
  unlockedAchievements: UnlockedAchievementDTO[];
  badgeCatalog: BadgeDefinition[];
}

export function GoalsView({
  goals,
  habits,
  last7Days,
  unlockedAchievements,
  badgeCatalog,
}: GoalsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // New Goal modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCategory, setGoalCategory] = useState("Career");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalMilestones, setGoalMilestones] = useState("");

  // New Habit modal
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [habitName, setHabitName] = useState("");
  const [habitCategory, setHabitCategory] = useState("Productivity");

  // Add milestone inline inputs keyed by goalId
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>(
    {}
  );

  const unlockedMap = new Map(
    unlockedAchievements.map((a) => [a.code, a])
  );

  function handleCreateGoal(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createGoalAction({
        title: goalTitle,
        category: goalCategory,
        targetDate: goalTarget ? new Date(goalTarget).toISOString() : null,
        milestonesText: goalMilestones,
      });
      if (!res?.error) {
        setGoalTitle("");
        setGoalMilestones("");
        setGoalModalOpen(false);
        router.refresh();
      }
    });
  }

  function handleCreateHabit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createHabitAction({
        name: habitName,
        category: habitCategory,
        targetFrequency: "DAILY",
      });
      if (!res?.error) {
        setHabitName("");
        setHabitModalOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
              <Target className="h-5 w-5" />
            </span>
            Goals, Habits &amp; Achievements
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track milestones, check off your 7-day habit grid, and unlock badges
            automatically
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="secondary">
                <Plus className="mr-1.5 h-4 w-4" />
                New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle>Create Goal</DialogTitle>
                <DialogDescription>
                  Define a target and optional initial milestones (one per line).
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateGoal} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="g-title">Goal Title</Label>
                  <Input
                    id="g-title"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Launch side project"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="g-cat">Category</Label>
                    <Input
                      id="g-cat"
                      value={goalCategory}
                      onChange={(e) => setGoalCategory(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="g-date">Target Date</Label>
                    <Input
                      id="g-date"
                      type="date"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-ms">Milestones (one per line)</Label>
                  <Textarea
                    id="g-ms"
                    rows={3}
                    value={goalMilestones}
                    onChange={(e) => setGoalMilestones(e.target.value)}
                    placeholder={"Design architecture\nShip MVP\nGet 10 beta users"}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Goal
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={habitModalOpen} onOpenChange={setHabitModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="success">
                <Plus className="mr-1.5 h-4 w-4" />
                New Habit
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle>Add Daily Habit</DialogTitle>
                <DialogDescription>
                  Track daily consistency and build streaks.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateHabit} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="h-name">Habit Name</Label>
                  <Input
                    id="h-name"
                    value={habitName}
                    onChange={(e) => setHabitName(e.target.value)}
                    placeholder="Meditate 10 minutes"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-cat">Category</Label>
                  <Input
                    id="h-cat"
                    value={habitCategory}
                    onChange={(e) => setHabitCategory(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="success" className="w-full" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Habit
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Goals + 7-Day Habit Tracker */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Goals */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Goals &amp; Milestones ({goals.length})
          </h2>
          {goals.map((goal) => {
            const doneCount = goal.milestones.filter(
              (m) => m.isCompleted
            ).length;
            const total = goal.milestones.length;
            const pct = total ? Math.round((doneCount / total) * 100) : 0;

            return (
              <Card key={goal.id} className="border-border bg-card shadow-xs">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base text-foreground">{goal.title}</CardTitle>
                      <CardDescription>
                        {goal.category}
                        {goal.targetDate
                          ? ` • Target ${new Date(
                              goal.targetDate
                            ).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}`
                          : ""}
                      </CardDescription>
                    </div>
                    <Badge
                      className={
                        goal.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30"
                          : "bg-sky-100 text-sky-700 border border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30"
                      }
                    >
                      {pct}%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    {goal.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            await toggleMilestoneAction(m.id);
                            router.refresh();
                          });
                        }}
                        className="w-full flex items-center gap-2 text-left text-xs hover:text-foreground py-0.5"
                      >
                        {m.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <span
                          className={
                            m.isCompleted
                              ? "line-through text-muted-foreground"
                              : "text-foreground"
                          }
                        >
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>

                  <form
                    className="flex gap-1.5 pt-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = milestoneInputs[goal.id]?.trim();
                      if (!val) return;
                      startTransition(async () => {
                        await addMilestoneAction({ goalId: goal.id, title: val });
                        setMilestoneInputs((prev) => ({
                          ...prev,
                          [goal.id]: "",
                        }));
                        router.refresh();
                      });
                    }}
                  >
                    <Input
                      value={milestoneInputs[goal.id] ?? ""}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      placeholder="Add milestone..."
                      className="h-7 text-xs bg-card border-border"
                    />
                    <Button type="submit" size="sm" className="h-7 px-2.5 text-xs">
                      Add
                    </Button>
                  </form>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 7-Day Interactive Habit Grid */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            7-Day Habit Tracker ({habits.length})
          </h2>
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-[1fr_repeat(7,2rem)] items-center gap-1.5 text-[11px] text-muted-foreground border-b border-border pb-2">
                <span>Habit</span>
                {last7Days.map((d) => (
                  <div key={d.key} className="text-center leading-tight">
                    <p>{d.label}</p>
                    <p className="text-foreground font-semibold">{d.dayNum}</p>
                  </div>
                ))}
              </div>

              {habits.map((habit) => {
                const doneSet = new Set(habit.completedDayKeys);
                return (
                  <div
                    key={habit.id}
                    className="grid grid-cols-[1fr_repeat(7,2rem)] items-center gap-1.5"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-medium text-foreground truncate">
                        {habit.name}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <Flame className="h-3 w-3 text-orange-500 dark:text-orange-400" />
                          {habit.currentStreak}d
                        </span>
                        <span>Best {habit.bestStreak}d</span>
                      </div>
                    </div>

                    {last7Days.map((d) => {
                      const done = doneSet.has(d.key);
                      return (
                        <button
                          key={d.key}
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              await toggleHabitLogAction({
                                habitId: habit.id,
                                dayKey: d.key,
                              });
                              router.refresh();
                            });
                          }}
                          title={`${habit.name} — ${d.key}`}
                          className={`h-8 w-8 rounded-md border flex items-center justify-center transition ${
                            done
                              ? "bg-emerald-500 border-emerald-600 text-white shadow-2xs dark:bg-emerald-500/25 dark:border-emerald-500/50 dark:text-emerald-300"
                              : "bg-muted/50 border-border text-muted-foreground hover:border-emerald-300 hover:bg-emerald-50 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10"
                          }`}
                        >
                          {done && <Check className="h-4 w-4" />}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Achievements Showcase */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
              <Trophy className="h-4 w-4" />
            </span>
            Achievements Showcase ({unlockedAchievements.length}/
            {badgeCatalog.length})
          </CardTitle>
          <CardDescription>
            Badges unlock automatically when milestones, habit streaks, and
            tracking targets are met
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {badgeCatalog.map((badge) => {
            const unlocked = unlockedMap.get(badge.code);
            return (
              <div
                key={badge.code}
                className={`rounded-lg border p-3.5 space-y-1.5 ${
                  unlocked
                    ? "border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50/60 dark:border-amber-500/30 dark:from-amber-500/10 dark:to-orange-500/5"
                    : "border-border bg-muted/40 opacity-65"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">
                    {badge.title}
                  </span>
                  {unlocked ? (
                    <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {badge.description}
                </p>
                {unlocked && (
                  <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300/80 pt-1">
                    Unlocked{" "}
                    {new Date(unlocked.unlockedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
