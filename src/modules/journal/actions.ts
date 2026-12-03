"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const journalSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  content: z.string().trim().min(1, "Reflection content is required"),
  moodScore: z.coerce.number().int().min(1).max(5),
  moodLabel: z.string().trim().min(1),
  date: z.string().optional(),
  scheduleItemId: z.string().optional().nullable(),
});

function revalidateJournalPaths() {
  revalidatePath("/");
  revalidatePath("/journal");
}

export async function createJournalEntryAction(
  input: z.infer<typeof journalSchema>
) {
  const user = await requireUser();
  const parsed = journalSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid entry" };
  }

  let scheduleItemId: string | null = null;
  if (parsed.data.scheduleItemId && parsed.data.scheduleItemId !== "NONE") {
    const item = await prisma.scheduleItem.findFirst({
      where: { id: parsed.data.scheduleItemId, userId: user.id },
    });
    if (item) scheduleItemId = item.id;
  }

  await prisma.journalEntry.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      content: parsed.data.content,
      moodScore: parsed.data.moodScore,
      moodLabel: parsed.data.moodLabel,
      date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
      scheduleItemId,
    },
  });

  revalidateJournalPaths();
  return { ok: true };
}

export async function deleteJournalEntryAction(id: string) {
  const user = await requireUser();
  const existing = await prisma.journalEntry.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return { error: "Entry not found" };

  await prisma.journalEntry.delete({ where: { id: existing.id } });
  revalidateJournalPaths();
  return { ok: true };
}
