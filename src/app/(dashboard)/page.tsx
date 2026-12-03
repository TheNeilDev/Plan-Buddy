import { Suspense } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckSquare,
  Flame,
  Wallet,
  AlertTriangle,
  Trophy,
  Clock,
  MapPin,
  Cake,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { detectScheduleConflicts } from "@/modules/intelligence/conflictDetector";
import { generateSmartSuggestions } from "@/modules/intelligence/smartPlanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  OverviewChart,
  type DailyActivityPoint,
} from "@/components/dashboard/overview-chart";
import { SmartSuggestionsWidget } from "@/modules/dashboard/smart-suggestions-widget";

function computeDaysUntilBirthday(birthday: Date | null, now: Date): number | null {
  if (!birthday) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const next = new Date(now.getFullYear(), birthday.getMonth(), birthday.getDate());
  if (next < today) next.setFullYear(now.getFullYear() + 1);
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

async function DashboardContent() {
  const user = await requireUser();
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setHours(23, 59, 59, 999);
  const endOf7Days = new Date(startOfDay.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startOf7DaysAgo = new Date(
    startOfDay.getTime() - 6 * 24 * 60 * 60 * 1000
  );
  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}`;
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    upcomingSchedule,
    openTasks,
    habits,
    habitLogs,
    recentExpenses,
    monthExpenses,
    monthBudgets,
    contacts,
    achievements,
  ] = await Promise.all([
    prisma.scheduleItem.findMany({
      where: {
        userId: user.id,
        endTime: { gte: startOfDay },
        startTime: { lte: endOf7Days },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.task.findMany({
      where: { userId: user.id, status: { not: "DONE" } },
      orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    }),
    prisma.habit.findMany({ where: { userId: user.id } }),
    prisma.habitLog.findMany({
      where: {
        habit: { userId: user.id },
        date: { gte: startOf7DaysAgo },
        completed: true,
      },
    }),
    prisma.expense.findMany({
      where: { userId: user.id, date: { gte: startOf7DaysAgo } },
    }),
    prisma.expense.findMany({
      where: { userId: user.id, date: { gte: startOfMonth } },
    }),
    prisma.budget.findMany({
      where: { userId: user.id, monthYear },
    }),
    prisma.contact.findMany({
      where: { userId: user.id, birthday: { not: null } },
    }),
    prisma.achievement.findMany({
      where: { userId: user.id },
      orderBy: { unlockedAt: "desc" },
      take: 4,
    }),
  ]);

  const todaysEvents = upcomingSchedule.filter(
    (s) => s.startTime <= endOfDay && s.endTime >= startOfDay
  );
  const highPriorityTasks = openTasks.filter(
    (t) => t.priority === "URGENT" || t.priority === "HIGH"
  );
  const conflicts = detectScheduleConflicts(upcomingSchedule, {
    workingHoursStart: user.workingHoursStart,
    workingHoursEnd: user.workingHoursEnd,
  });
  const suggestions = generateSmartSuggestions({
    tasks: openTasks,
    scheduleItems: upcomingSchedule,
    workingHoursStart: user.workingHoursStart,
    workingHoursEnd: user.workingHoursEnd,
    now,
    maxSuggestions: 4,
  });

  const maxStreak = habits.reduce(
    (max, h) => Math.max(max, h.currentStreak),
    0
  );
  const totalMonthBudget = monthBudgets.reduce(
    (s, b) => s + Number(b.monthlyLimit),
    0
  );
  const totalMonthSpent = monthExpenses.reduce(
    (s, e) => s + Number(e.amount),
    0
  );
  const budgetRemaining = totalMonthBudget - totalMonthSpent;

  const upcomingBirthdays = contacts
    .map((c) => ({
      id: c.id,
      name: c.name,
      relationship: c.relationship,
      daysUntil: computeDaysUntilBirthday(c.birthday, now),
    }))
    .filter((c) => c.daysUntil !== null && c.daysUntil <= 45)
    .sort((a, b) => (a.daysUntil ?? 999) - (b.daysUntil ?? 999));

  const chartData: DailyActivityPoint[] = [];
  for (let i = -6; i <= 0; i++) {
    const day = new Date(startOfDay);
    day.setDate(day.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString("en-US", { weekday: "short" });

    const habitsDone = habitLogs.filter(
      (l) => l.date.toISOString().slice(0, 10) === key
    ).length;
    const daySpend = recentExpenses
      .filter((e) => e.date.toISOString().slice(0, 10) === key)
      .reduce((sum, e) => sum + Number(e.amount), 0);

    chartData.push({
      day: label,
      habitsDone,
      expenses: Math.round(daySpend),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-zinc-400">
            Work window {user.workingHoursStart}–{user.workingHoursEnd} • Default
            commute: {user.defaultCommuteMode}
          </p>
        </div>
        {conflicts.length > 0 && (
          <Link href="/planner">
            <Badge className="bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 px-3 py-1">
              <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
              {conflicts.length} schedule conflict
              {conflicts.length > 1 ? "s" : ""} detected
            </Badge>
          </Link>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Today&apos;s Events
            </CardTitle>
            <CalendarDays className="h-4 w-4 text-sky-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-50">
              {todaysEvents.length}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {upcomingSchedule.length} total in next 7 days
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              High-Priority Tasks
            </CardTitle>
            <CheckSquare className="h-4 w-4 text-indigo-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-50">
              {highPriorityTasks.length}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {openTasks.length} total open tasks
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Active Habit Streaks
            </CardTitle>
            <Flame className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-50">
              {maxStreak} days top
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {habits.filter((h) => h.currentStreak > 0).length} of{" "}
              {habits.length} habits active
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Monthly Budget Left
            </CardTitle>
            <Wallet className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-zinc-50">
              ${budgetRemaining.toFixed(0)}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              ${totalMonthSpent.toFixed(2)} spent of $
              {totalMonthBudget.toFixed(0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Timeline + Smart Suggestions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                Today&apos;s Timeline &amp; Alerts
              </CardTitle>
              <CardDescription>
                Live agenda with overlap &amp; commute checks
              </CardDescription>
            </div>
            <Link
              href="/calendar"
              className="text-xs text-zinc-400 hover:text-zinc-100"
            >
              Full Calendar →
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {conflicts.slice(0, 2).map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-200 flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{c.message}</span>
              </div>
            ))}

            {(todaysEvents.length ? todaysEvents : upcomingSchedule.slice(0, 4)).map(
              (item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-zinc-100 truncate">
                      {item.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {item.startTime.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        {item.startTime.toLocaleTimeString("en-US", {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                      {item.locationName && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3" />
                          {item.locationName}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-zinc-700 text-[10px] text-zinc-300 shrink-0"
                  >
                    {item.category}
                  </Badge>
                </div>
              )
            )}
          </CardContent>
        </Card>

        <SmartSuggestionsWidget suggestions={suggestions} />
      </div>

      {/* Analytics + Upcoming Birthdays & Achievements */}
      <div className="grid gap-6 lg:grid-cols-7">
        <Card className="lg:col-span-4 border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">7-Day Momentum &amp; Spend</CardTitle>
            <CardDescription>
              Daily completed habits alongside logged expenses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OverviewChart data={chartData} />
          </CardContent>
        </Card>

        <div className="lg:col-span-3 space-y-6">
          <Card className="border-zinc-800 bg-zinc-900/60">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Cake className="h-4 w-4 text-pink-400" />
                Upcoming Birthdays
              </CardTitle>
              <Link
                href="/people"
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                People →
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {upcomingBirthdays.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  No birthdays in the next 45 days.
                </p>
              ) : (
                upcomingBirthdays.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-md border border-zinc-800/80 bg-zinc-950/60 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-zinc-200">{b.name}</span>
                    <Badge className="bg-pink-500/15 text-pink-300 border border-pink-500/30">
                      {b.daysUntil === 0 ? "Today!" : `in ${b.daysUntil}d`}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-zinc-800 bg-zinc-900/60">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                Recent Badges
              </CardTitle>
              <Link
                href="/goals"
                className="text-xs text-zinc-400 hover:text-zinc-100"
              >
                All Badges →
              </Link>
            </CardHeader>
            <CardContent className="space-y-2">
              {achievements.slice(0, 3).map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-md border border-zinc-800/80 bg-zinc-950/60 px-3 py-2"
                >
                  <p className="text-xs font-medium text-zinc-100">
                    {ach.title}
                  </p>
                  <p className="text-[11px] text-zinc-400">{ach.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-zinc-400 py-8">Loading dashboard...</div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
