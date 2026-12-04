import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PeopleView, type ContactDTO } from "@/modules/people/people-view";

function computeDaysUntilBirthday(birthday: Date | null, now: Date): number | null {
  if (!birthday) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const next = new Date(now.getFullYear(), birthday.getMonth(), birthday.getDate());
  if (next < today) {
    next.setFullYear(now.getFullYear() + 1);
  }
  return Math.round((next.getTime() - today.getTime()) / 86400000);
}

async function PeopleContent() {
  const user = await requireUser();
  const now = new Date();
  const contacts = await prisma.contact.findMany({
    where: { userId: user.id },
    include: {
      scheduleItems: {
        select: { id: true, title: true, startTime: true },
        orderBy: { startTime: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  const dtos: ContactDTO[] = contacts.map((c) => ({
    id: c.id,
    name: c.name,
    relationship: c.relationship,
    birthday: c.birthday ? c.birthday.toISOString() : null,
    phone: c.phone,
    email: c.email,
    notes: c.notes,
    daysUntilBirthday: computeDaysUntilBirthday(c.birthday, now),
    scheduleItems: c.scheduleItems.map((ev) => ({
      id: ev.id,
      title: ev.title,
      startTime: ev.startTime.toISOString(),
    })),
  }));

  return <PeopleView contacts={dtos} />;
}

export default function PeoplePage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-muted-foreground py-8">Loading contacts...</div>
      }
    >
      <PeopleContent />
    </Suspense>
  );
}
