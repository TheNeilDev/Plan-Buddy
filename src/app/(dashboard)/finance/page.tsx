import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  FinanceView,
  type DailySpendPoint,
  type ExpenseDTO,
} from "@/modules/finance/finance-view";
import type { BudgetComparisonPoint } from "@/components/finance/finance-chart";

async function FinanceContent() {
  const user = await requireUser();
  const now = new Date();
  const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}`;

  const [budgets, expenses, scheduleItems] = await Promise.all([
    prisma.budget.findMany({
      where: { userId: user.id, monthYear },
      orderBy: { category: "asc" },
    }),
    prisma.expense.findMany({
      where: { userId: user.id },
      include: { scheduleItem: { select: { title: true } } },
      orderBy: { date: "desc" },
    }),
    prisma.scheduleItem.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { startTime: "desc" },
      take: 20,
    }),
  ]);

  const spendByCategory = new Map<string, number>();
  for (const exp of expenses) {
    spendByCategory.set(
      exp.category,
      (spendByCategory.get(exp.category) ?? 0) + Number(exp.amount)
    );
  }

  const allCategories = new Set([
    ...budgets.map((b) => b.category),
    ...expenses.map((e) => e.category),
  ]);

  const categoryData: BudgetComparisonPoint[] = Array.from(allCategories).map(
    (cat) => {
      const budget = budgets.find((b) => b.category === cat);
      return {
        category: cat,
        spent: Number((spendByCategory.get(cat) ?? 0).toFixed(2)),
        limit: budget ? Number(budget.monthlyLimit) : 0,
      };
    }
  );

  const dailySpendData: DailySpendPoint[] = [];
  for (let i = -13; i <= 0; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const daySum = expenses
      .filter((e) => e.date.toISOString().slice(0, 10) === key)
      .reduce((s, e) => s + Number(e.amount), 0);
    dailySpendData.push({
      day: d.toLocaleDateString("en-US", { month: "numeric", day: "numeric" }),
      amount: Number(daySum.toFixed(2)),
    });
  }

  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalBudget = budgets.reduce((s, b) => s + Number(b.monthlyLimit), 0);

  const expenseDtos: ExpenseDTO[] = expenses.map((e) => ({
    id: e.id,
    amount: Number(e.amount),
    category: e.category,
    date: e.date.toISOString(),
    description: e.description,
    scheduleTitle: e.scheduleItem?.title ?? null,
  }));

  return (
    <FinanceView
      monthYear={monthYear}
      totalSpent={totalSpent}
      totalBudget={totalBudget}
      categoryData={categoryData}
      dailySpendData={dailySpendData}
      expenses={expenseDtos}
      scheduleOptions={scheduleItems}
    />
  );
}

export default function FinancePage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading finance data...</div>
      }
    >
      <FinanceContent />
    </Suspense>
  );
}
