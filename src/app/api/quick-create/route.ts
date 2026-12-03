import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ScheduleCategory, TaskMode, TaskPriority } from "@prisma/client";

const quickCreateSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("schedule"),
    title: z.string().trim().min(1, "Title is required"),
    category: z.nativeEnum(ScheduleCategory),
    startTime: z.string().min(1),
    endTime: z.string().min(1),
    locationName: z.string().trim().optional(),
    estimatedTravelMinutes: z.coerce.number().int().min(0).default(0),
    reminderMinutesBefore: z.coerce.number().int().min(0).default(15),
    notes: z.string().trim().optional(),
  }),
  z.object({
    type: z.literal("task"),
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional(),
    priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
    mode: z.nativeEnum(TaskMode).default(TaskMode.GENERAL),
    dueDate: z.string().optional(),
    estimatedDurationMinutes: z.coerce.number().int().min(5).optional(),
    locationName: z.string().trim().optional(),
  }),
  z.object({
    type: z.literal("expense"),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    category: z.string().trim().min(1, "Category is required"),
    date: z.string().min(1),
    description: z.string().trim().optional(),
  }),
  z.object({
    type: z.literal("journal"),
    title: z.string().trim().min(1, "Title is required"),
    content: z.string().trim().min(1, "Content is required"),
    moodScore: z.coerce.number().int().min(1).max(5),
    moodLabel: z.string().trim().min(1),
    date: z.string().optional(),
  }),
]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = quickCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    const data = parsed.data;

    if (data.type === "schedule") {
      const startTime = new Date(data.startTime);
      const endTime = new Date(data.endTime);
      if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
        return NextResponse.json({ error: "Invalid schedule dates" }, { status: 400 });
      }
      if (endTime <= startTime) {
        return NextResponse.json(
          { error: "End time must be after start time" },
          { status: 400 }
        );
      }

      const created = await prisma.scheduleItem.create({
        data: {
          userId,
          title: data.title,
          category: data.category,
          startTime,
          endTime,
          locationName: data.locationName || null,
          estimatedTravelMinutes: data.estimatedTravelMinutes,
          reminderMinutesBefore: data.reminderMinutesBefore,
          notes: data.notes || null,
        },
      });
      return NextResponse.json({ item: created }, { status: 201 });
    }

    if (data.type === "task") {
      const created = await prisma.task.create({
        data: {
          userId,
          title: data.title,
          description: data.description || null,
          priority: data.priority,
          mode: data.mode,
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          estimatedDurationMinutes: data.estimatedDurationMinutes ?? null,
          locationName: data.locationName || null,
        },
      });
      return NextResponse.json({ item: created }, { status: 201 });
    }

    if (data.type === "expense") {
      const created = await prisma.expense.create({
        data: {
          userId,
          amount: data.amount,
          category: data.category,
          date: new Date(data.date),
          description: data.description || null,
        },
      });
      return NextResponse.json({ item: created }, { status: 201 });
    }

    const created = await prisma.journalEntry.create({
      data: {
        userId,
        title: data.title,
        content: data.content,
        moodScore: data.moodScore,
        moodLabel: data.moodLabel,
        date: data.date ? new Date(data.date) : new Date(),
      },
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save item" },
      { status: 500 }
    );
  }
}
