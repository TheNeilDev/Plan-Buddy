"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const contactSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Contact name is required"),
  relationship: z.string().trim().optional().nullable(),
  birthday: z.string().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

function revalidatePeoplePaths() {
  revalidatePath("/");
  revalidatePath("/people");
}

export async function upsertContactAction(input: z.infer<typeof contactSchema>) {
  const user = await requireUser();
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid contact" };
  }

  const data = {
    name: parsed.data.name,
    relationship: parsed.data.relationship || null,
    birthday: parsed.data.birthday ? new Date(parsed.data.birthday) : null,
    phone: parsed.data.phone || null,
    email: parsed.data.email || null,
    notes: parsed.data.notes || null,
  };

  if (parsed.data.id) {
    const existing = await prisma.contact.findFirst({
      where: { id: parsed.data.id, userId: user.id },
    });
    if (!existing) return { error: "Contact not found" };
    await prisma.contact.update({ where: { id: existing.id }, data });
  } else {
    await prisma.contact.create({ data: { userId: user.id, ...data } });
  }

  revalidatePeoplePaths();
  return { ok: true };
}

export async function deleteContactAction(id: string) {
  const user = await requireUser();
  const existing = await prisma.contact.findFirst({
    where: { id, userId: user.id },
  });
  if (!existing) return { error: "Contact not found" };

  await prisma.contact.delete({ where: { id: existing.id } });
  revalidatePeoplePaths();
  return { ok: true };
}
