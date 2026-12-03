"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Mail,
  Phone,
  Cake,
  Calendar,
  Plus,
  Trash2,
  Pencil,
  Loader2,
} from "lucide-react";
import { upsertContactAction, deleteContactAction } from "./actions";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ContactDTO {
  id: string;
  name: string;
  relationship: string | null;
  birthday: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  daysUntilBirthday: number | null;
  scheduleItems: Array<{
    id: string;
    title: string;
    startTime: string;
  }>;
}

export function PeopleView({ contacts }: { contacts: ContactDTO[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [birthday, setBirthday] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.relationship ?? "").toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const upcomingBirthdays = useMemo(
    () =>
      contacts
        .filter((c) => c.daysUntilBirthday !== null && c.daysUntilBirthday <= 45)
        .sort(
          (a, b) => (a.daysUntilBirthday ?? 999) - (b.daysUntilBirthday ?? 999)
        ),
    [contacts]
  );

  function openCreate() {
    setEditId(undefined);
    setName("");
    setRelationship("");
    setBirthday("");
    setPhone("");
    setEmail("");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(c: ContactDTO) {
    setEditId(c.id);
    setName(c.name);
    setRelationship(c.relationship ?? "");
    setBirthday(c.birthday ? c.birthday.slice(0, 10) : "");
    setPhone(c.phone ?? "");
    setEmail(c.email ?? "");
    setNotes(c.notes ?? "");
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await upsertContactAction({
        id: editId,
        name,
        relationship: relationship || null,
        birthday: birthday ? new Date(birthday).toISOString() : null,
        phone: phone || null,
        email: email || null,
        notes: notes || null,
      });
      if (!res?.error) {
        setModalOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 flex items-center gap-2">
            <Users className="h-6 w-6 text-cyan-400" />
            People Manager
          </h1>
          <p className="text-sm text-zinc-400">
            Contacts, relationship notes, linked events &amp; birthday
            countdowns
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contacts..."
            className="w-48 h-8 bg-zinc-900 border-zinc-800 text-xs"
          />
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" />
            Add Contact
          </Button>
        </div>
      </div>

      {upcomingBirthdays.length > 0 && (
        <div className="rounded-xl border border-pink-500/30 bg-pink-500/10 p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-pink-200 flex items-center gap-1.5">
            <Cake className="h-4 w-4 text-pink-400" />
            Upcoming Birthdays:
          </span>
          {upcomingBirthdays.map((c) => (
            <Badge
              key={c.id}
              className="bg-pink-500/20 text-pink-200 border border-pink-500/30 text-xs"
            >
              {c.name} •{" "}
              {c.daysUntilBirthday === 0
                ? "Today!"
                : `in ${c.daysUntilBirthday}d`}
            </Badge>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((contact) => (
          <Card key={contact.id} className="border-zinc-800 bg-zinc-900/60">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{contact.name}</CardTitle>
                  <CardDescription>
                    {contact.relationship ?? "Contact"}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-1">
                  {contact.birthday && (
                    <Badge
                      variant="outline"
                      className="border-pink-500/30 text-pink-300 bg-pink-500/10 text-[11px]"
                    >
                      <Cake className="mr-1 h-3 w-3" />
                      {new Date(contact.birthday).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(contact)}
                    className="p-1 text-zinc-500 hover:text-zinc-200"
                    title="Edit contact"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        await deleteContactAction(contact.id);
                        router.refresh();
                      });
                    }}
                    className="p-1 text-zinc-500 hover:text-red-400"
                    title="Delete contact"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1 text-zinc-400">
                {contact.email && (
                  <p className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    {contact.email}
                  </p>
                )}
                {contact.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    {contact.phone}
                  </p>
                )}
              </div>

              {contact.notes && (
                <p className="text-zinc-300 leading-relaxed">{contact.notes}</p>
              )}

              {contact.scheduleItems.length > 0 && (
                <div className="pt-2 border-t border-zinc-800/80 space-y-1">
                  <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Linked Events
                  </p>
                  {contact.scheduleItems.map((ev) => (
                    <p key={ev.id} className="text-[11px] text-zinc-300 truncate">
                      • {ev.title} (
                      {new Date(ev.startTime).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                      )
                    </p>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="border-zinc-800 bg-zinc-950 text-zinc-100">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Contact" : "Add Contact"}</DialogTitle>
            <DialogDescription>
              Keep relationship notes, contact info, and birthdays organized.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-name">Name</Label>
                <Input
                  id="p-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-rel">Relationship</Label>
                <Input
                  id="p-rel"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Friend / Colleague"
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="p-email">Email</Label>
                <Input
                  id="p-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="p-phone">Phone</Label>
                <Input
                  id="p-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-bday">Birthday</Label>
              <Input
                id="p-bday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-notes">Notes</Label>
              <Textarea
                id="p-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editId ? "Save Changes" : "Add Contact"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
