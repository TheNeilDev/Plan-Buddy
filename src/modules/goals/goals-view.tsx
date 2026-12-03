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
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 flex items-center gap-2">
            <Target className="h-6 w-6 text-emerald-400" />
            Goals, Habits &amp; Achievements
          </h1>
          <p className="text-sm text-zinc-400">
            Track milestones, check off your 7-day habit grid, and unlock badges
            automatically
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="border-zinc-800">
                <Plus className="mr-1.5 h-4 w-4" />
                New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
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
                    className="bg-zinc-900 border-zinc-800"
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
                      className="bg-zinc-900 border-zinc-800"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="g-date">Target Date</Label>
                    <Input
                      id="g-date"
                      type="date"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="bg-zinc-900 border-zinc-800"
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
                    className="bg-zinc-900 border-zinc-800"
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
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                New Habit
              </Button>
            </DialogTrigger>
            <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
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
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="h-cat">Category</Label>
                  <Input
                    id="h-cat"
                    value={habitCategory}
                    onChange={(e) => setHabitCategory(e.target.value)}
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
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
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Goals &amp; Milestones ({goals.length})
          </h2>
          {goals.map((goal) => {
            const doneCount = goal.milestones.filter(
              (m) => m.isCompleted
            ).length;
            const total = goal.milestones.length;
            const pct = total ? Math.round((doneCount / total) * 100) : 0;

            return (
              <Card key={goal.id} className="border-zinc-800 bg-zinc-900/60">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{goal.title}</CardTitle>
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
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-zinc-800 text-zinc-200"
                      }
                    >
                      {pct}%
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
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
                        className="w-full flex items-center gap-2 text-left text-xs hover:text-zinc-100 py-0.5"
                      >
                        {m.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="h-4 w-4 text-zinc-500 shrink-0" />
                        )}
                        <span
                          className={
                            m.isCompleted
                              ? "line-through text-zinc-500"
                              : "text-zinc-200"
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
                      className="h-7 text-xs bg-zinc-950 border-zinc-800"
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
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            7-Day Habit Tracker ({habits.length})
          </h2>
          <Card className="border-zinc-800 bg-zinc-900/60">
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-[1fr_repeat(7,2rem)] items-center gap-1.5 text-[11px] text-zinc-500 border-b border-zinc-800 pb-2">
                <span>Habit</span>
                {last7Days.map((d) => (
                  <div key={d.key} className="text-center leading-tight">
                    <p>{d.label}</p>
                    <p className="text-zinc-300 font-medium">{d.dayNum}</p>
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
                      <p className="text-sm font-medium text-zinc-100 truncate">
                        {habit.name}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <Flame className="h-3 w-3" />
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
                              ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-300"
                              : "bg-zinc-950 border-zinc-800 text-zinc-600 hover:border-zinc-600"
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
      <Card className="border-zinc-800 bg-zinc-900/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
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
                    ? "border-amber-500/30 bg-amber-500/5"
                    : "border-zinc-800 bg-zinc-950/50 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-zinc-100">
                    {badge.title}
                  </span>
                  {unlocked ? (
                    <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {badge.description}
                </p>
                {unlocked && (
                  <p className="text-[10px] text-amber-300/80 pt-1">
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
