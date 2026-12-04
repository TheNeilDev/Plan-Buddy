"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Wallet,
  Receipt,
  Plus,
  Trash2,
  Loader2,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  createExpenseAction,
  deleteExpenseAction,
  upsertBudgetAction,
} from "./actions";
import {
  FinanceChart,
  type BudgetComparisonPoint,
} from "@/components/finance/finance-chart";
import { useTheme } from "@/components/theme-provider";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ExpenseDTO {
  id: string;
  amount: number;
  category: string;
  date: string;
  description: string | null;
  scheduleTitle: string | null;
}

export interface DailySpendPoint {
  day: string;
  amount: number;
}

interface FinanceViewProps {
  monthYear: string;
  totalSpent: number;
  totalBudget: number;
  categoryData: BudgetComparisonPoint[];
  dailySpendData: DailySpendPoint[];
  expenses: ExpenseDTO[];
  scheduleOptions: Array<{ id: string; title: string }>;
}

const CATEGORIES = [
  "Food & Dining",
  "Transport",
  "Events & Social",
  "Learning",
  "Errands & Home",
];

export function FinanceView({
  monthYear,
  totalSpent,
  totalBudget,
  categoryData,
  dailySpendData,
  expenses,
  scheduleOptions,
}: FinanceViewProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [isPending, startTransition] = useTransition();

  // Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [scheduleItemId, setScheduleItemId] = useState("NONE");

  // Budget Modal
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetCat, setBudgetCat] = useState("Food & Dining");
  const [budgetLimit, setBudgetLimit] = useState("500");

  const remaining = totalBudget - totalSpent;

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createExpenseAction({
        amount: Number(amount),
        category,
        date: new Date(date).toISOString(),
        description: description || null,
        scheduleItemId: scheduleItemId === "NONE" ? null : scheduleItemId,
      });
      if (!res?.error) {
        setAmount("");
        setDescription("");
        setExpOpen(false);
        router.refresh();
      }
    });
  }

  function handleSaveBudget(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await upsertBudgetAction({
        category: budgetCat,
        monthlyLimit: Number(budgetLimit),
        monthYear,
      });
      if (!res?.error) {
        setBudgetOpen(false);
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
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-400">
              <Wallet className="h-5 w-5" />
            </span>
            Personal Finance
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track expenses, monthly category limits &amp; event-linked spending (
            {monthYear})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/15 dark:text-teal-300 px-3 py-1 font-medium"
          >
            Remaining: ${remaining.toFixed(2)}
          </Badge>

          <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="secondary">
                Set Budget
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle>Set Monthly Category Budget</DialogTitle>
                <DialogDescription>
                  Update or create a monthly spending cap for {monthYear}.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSaveBudget} className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={budgetCat} onValueChange={setBudgetCat}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="b-limit">Monthly Limit ($)</Label>
                  <Input
                    id="b-limit"
                    type="number"
                    min={1}
                    step="1"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Budget
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={expOpen} onOpenChange={setExpOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-teal-600 text-white hover:bg-teal-700">
                <Plus className="mr-1.5 h-4 w-4" />
                Log Expense
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card text-foreground">
              <DialogHeader>
                <DialogTitle>Log Expense</DialogTitle>
                <DialogDescription>
                  Record a transaction and optionally link it to a scheduled
                  event.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddExpense} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="f-amt">Amount ($)</Label>
                    <Input
                      id="f-amt"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="32.50"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="f-date">Date</Label>
                    <Input
                      id="f-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Link to Event (optional)</Label>
                  <Select
                    value={scheduleItemId}
                    onValueChange={setScheduleItemId}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Standalone expense</SelectItem>
                      {scheduleOptions.map((ev) => (
                        <SelectItem key={ev.id} value={ev.id}>
                          {ev.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="f-desc">Description</Label>
                  <Input
                    id="f-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Dinner or transit reload"
                  />
                </div>
                <Button type="submit" className="w-full bg-teal-600 text-white hover:bg-teal-700" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Expense
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-foreground">Spending by Category</CardTitle>
            <CardDescription>Actual spend vs monthly budget cap</CardDescription>
          </CardHeader>
          <CardContent>
            <FinanceChart data={categoryData} />
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
                <TrendingUp className="h-4 w-4" />
              </span>
              Daily Spend Trend (14d)
            </CardTitle>
            <CardDescription>Daily expenditure velocity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={dailySpendData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#334155" : "#e2e8f0"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "10px",
                      color: isDark ? "#f8fafc" : "#0f172a",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Daily Spend ($)"
                    stroke="#ea7b24"
                    fill="#fb923c"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bars + Ledger */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-foreground">Category Progress</CardTitle>
            <CardDescription>
              Total ${totalSpent.toFixed(2)} of ${totalBudget.toFixed(0)} budget
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {categoryData.map((row) => {
              const pct = row.limit
                ? Math.min(100, Math.round((row.spent / row.limit) * 100))
                : 0;
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground font-medium">
                      {row.category}
                    </span>
                    <span className="text-muted-foreground">
                      ${row.spent.toFixed(2)} / ${row.limit.toFixed(0)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 85 ? "bg-orange-500" : "bg-teal-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                <Receipt className="h-4 w-4" />
              </span>
              Expense Ledger ({expenses.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {exp.description ?? exp.category}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {exp.category} •{" "}
                    {new Date(exp.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                    {exp.scheduleTitle ? ` • Linked: ${exp.scheduleTitle}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold text-foreground">
                    ${exp.amount.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        await deleteExpenseAction(exp.id);
                        router.refresh();
                      });
                    }}
                    className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400"
                    title="Delete expense"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
