import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  JournalView,
  type JournalEntryDTO,
} from "@/modules/journal/journal-view";

async function JournalContent() {
  const user = await requireUser();
  const [entries, scheduleItems] = await Promise.all([
    prisma.journalEntry.findMany({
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

  const dtos: JournalEntryDTO[] = entries.map((e) => ({
    id: e.id,
    date: e.date.toISOString(),
    moodScore: e.moodScore,
    moodLabel: e.moodLabel,
    title: e.title,
    content: e.content,
    scheduleTitle: e.scheduleItem?.title ?? null,
  }));

  return <JournalView entries={dtos} scheduleOptions={scheduleItems} />;
}

export default function JournalPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading journal...</div>
      }
    >
      <JournalContent />
    </Suspense>
  );
}
