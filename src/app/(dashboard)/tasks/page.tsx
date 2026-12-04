import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { TasksView, type TaskItemDTO } from "@/modules/tasks/tasks-view";

async function TasksContent() {
  const user = await requireUser();
  const [tasks, goals] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id },
      include: { goal: { select: { title: true } } },
      orderBy: [{ status: "asc" }, { priority: "desc" }, { dueDate: "asc" }],
    }),
    prisma.goal.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      orderBy: { title: "asc" },
    }),
  ]);

  const dtos: TaskItemDTO[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    mode: t.mode,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    estimatedDurationMinutes: t.estimatedDurationMinutes,
    locationName: t.locationName,
    goalId: t.goalId,
    goalTitle: t.goal?.title ?? null,
  }));

  return <TasksView tasks={dtos} goals={goals} />;
}

export default function TasksPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading tasks...</div>
      }
    >
      <TasksContent />
    </Suspense>
  );
}
