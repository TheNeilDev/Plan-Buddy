"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { evaluateAndUnlockAchievements } from "@/modules/goals/achievements";

const createExpenseSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  category: z.string().trim().min(1, "Category is required"),
  date: z.string().min(1),
  description: z.string().trim().optional().nullable(),
  scheduleItemId: z.string().optional().nullable(),
});

const upsertBudgetSchema = z.object({
  category: z.string().trim().min(1, "Category is required"),
  monthlyLimit: z.coerce.number().positive("Limit must be greater than 0"),
  monthYear: z.string().regex(/^\d{4}-\d{2}$/, "Invalid month-year"),
});

function revalidateFinancePaths() {
  revalidatePath("/");
  revalidatePath("/finance");
  revalidatePath("/events");
  revalidatePath("/goals");
}

export async function createExpenseAction(
  input: z.infer<typeof createExpenseSchema>
) {
  const user = await requireUser();
  const parsed = createExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid expense" };
  }

  let scheduleItemId: string | null = null;
  if (parsed.data.scheduleItemId && parsed.data.scheduleItemId !== "NONE") {
    const item = await prisma.scheduleItem.findFirst({
      where: { id: parsed.data.scheduleItemId, userId: user.id },
    });
    if (item) scheduleItemId = item.id;
  }

  await prisma.expense.create({
    data: {
      userId: user.id,
      amount: parsed.data.amount,
      category: parsed.data.category,
      date: new Date(parsed.data.date),
      description: parsed.data.description || null,
      scheduleItemId,
    },
  });

  await evaluateAndUnlockAchievements(user.id);
  revalidateFinancePaths();
  return { ok: true };
}

export async function deleteExpenseAction(id: string) {
  const user = await requireUser();
  const existing = await prisma.expense.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return { error: "Expense not found" };

  await prisma.expense.delete({ where: { id: existing.id } });
  revalidateFinancePaths();
  return { ok: true };
}

export async function upsertBudgetAction(
  input: z.infer<typeof upsertBudgetSchema>
) {
  const user = await requireUser();
  const parsed = upsertBudgetSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid budget" };
  }

  await prisma.budget.upsert({
    where: {
      userId_category_monthYear: {
        userId: user.id,
        category: parsed.data.category,
        monthYear: parsed.data.monthYear,
      },
    },
    create: {
      userId: user.id,
      category: parsed.data.category,
      monthlyLimit: parsed.data.monthlyLimit,
      monthYear: parsed.data.monthYear,
    },
    update: {
      monthlyLimit: parsed.data.monthlyLimit,
    },
  });

  revalidateFinancePaths();
  return { ok: true };
}
