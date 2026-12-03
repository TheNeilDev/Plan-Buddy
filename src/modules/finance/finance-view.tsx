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
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 flex items-center gap-2">
            <Wallet className="h-6 w-6 text-amber-400" />
            Personal Finance
          </h1>
          <p className="text-sm text-zinc-400">
            Track expenses, monthly category limits &amp; event-linked spending (
            {monthYear})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="border-zinc-800 text-zinc-200 px-3 py-1"
          >
            Remaining: ${remaining.toFixed(2)}
          </Badge>

          <Dialog open={budgetOpen} onOpenChange={setBudgetOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="border-zinc-800">
                Set Budget
              </Button>
            </DialogTrigger>
            <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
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
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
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
                    className="bg-zinc-900 border-zinc-800"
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
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                Log Expense
              </Button>
            </DialogTrigger>
            <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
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
                      className="bg-zinc-900 border-zinc-800"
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
                      className="bg-zinc-900 border-zinc-800"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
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
                    <SelectTrigger className="bg-zinc-900 border-zinc-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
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
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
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
        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>Actual spend vs monthly budget cap</CardDescription>
          </CardHeader>
          <CardContent>
            <FinanceChart data={categoryData} />
          </CardContent>
        </Card>

        <Card className="border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-sky-400" />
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
                    stroke="#27272a"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke="#71717a"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#71717a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#09090b",
                      borderColor: "#27272a",
                      borderRadius: "8px",
                      color: "#f4f4f5",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    name="Daily Spend ($)"
                    stroke="#f59e0b"
                    fill="#f59e0b"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bars + Ledger */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2 border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle>Category Progress</CardTitle>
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
                    <span className="text-zinc-200 font-medium">
                      {row.category}
                    </span>
                    <span className="text-zinc-400">
                      ${row.spent.toFixed(2)} / ${row.limit.toFixed(0)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 85 ? "bg-amber-500" : "bg-sky-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-zinc-400" />
              Expense Ledger ({expenses.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-100 truncate">
                    {exp.description ?? exp.category}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">
                    {exp.category} •{" "}
                    {new Date(exp.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                    {exp.scheduleTitle ? ` • Linked: ${exp.scheduleTitle}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold text-zinc-100">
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
                    className="text-zinc-600 hover:text-red-400"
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
