"use server";

import { revalidatePath } from "next/cache";
import { TaskMode, TaskPriority, TaskStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required"),
  description: z.string().trim().optional().nullable(),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  mode: z.nativeEnum(TaskMode).default(TaskMode.GENERAL),
  dueDate: z.string().optional().nullable(),
  estimatedDurationMinutes: z.coerce.number().int().min(5).optional().nullable(),
  locationName: z.string().trim().optional().nullable(),
  goalId: z.string().optional().nullable(),
});

function revalidateTaskPaths() {
  revalidatePath("/");
  revalidatePath("/tasks");
  revalidatePath("/planner");
}

export async function createTaskAction(input: z.infer<typeof createTaskSchema>) {
  const user = await requireUser();
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid task data" };
  }

  const created = await prisma.task.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      priority: parsed.data.priority,
      mode: parsed.data.mode,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
      estimatedDurationMinutes: parsed.data.estimatedDurationMinutes ?? 30,
      locationName: parsed.data.locationName || null,
      goalId: parsed.data.goalId || null,
    },
  });

  revalidateTaskPaths();
  return { taskId: created.id };
}

export async function updateTaskStatusAction(input: {
  id: string;
  status: TaskStatus;
}) {
  const user = await requireUser();
  const existing = await prisma.task.findFirst({
    where: { id: input.id, userId: user.id },
  });
  if (!existing) {
    return { error: "Task not found" };
  }

  await prisma.task.update({
    where: { id: existing.id },
    data: { status: input.status },
  });

  revalidateTaskPaths();
  return { ok: true };
}

export async function deleteTaskAction(id: string) {
  const user = await requireUser();
  const existing = await prisma.task.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) {
    return { error: "Task not found" };
  }

  await prisma.task.delete({ where: { id: existing.id } });
  revalidateTaskPaths();
  return { ok: true };
}
