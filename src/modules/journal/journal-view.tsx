"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Smile, Trash2, Plus, Loader2 } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { createJournalEntryAction, deleteJournalEntryAction } from "./actions";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface JournalEntryDTO {
  id: string;
  date: string;
  moodScore: number;
  moodLabel: string;
  title: string;
  content: string;
  scheduleTitle: string | null;
}

interface JournalViewProps {
  entries: JournalEntryDTO[];
  scheduleOptions: Array<{ id: string; title: string }>;
}

const MOOD_PRESETS = [
  { score: 1, label: "Drained" },
  { score: 2, label: "Low" },
  { score: 3, label: "Neutral" },
  { score: 4, label: "Focused" },
  { score: 5, label: "Energized" },
];

export function JournalView({ entries, scheduleOptions }: JournalViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [moodScore, setMoodScore] = useState(4);
  const [moodLabel, setMoodLabel] = useState("Focused");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [scheduleItemId, setScheduleItemId] = useState("NONE");

  const avgMood = entries.length
    ? (
        entries.reduce((sum, e) => sum + e.moodScore, 0) / entries.length
      ).toFixed(1)
    : "—";

  const chartData = [...entries]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((e) => ({
      day: new Date(e.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      mood: e.moodScore,
      label: e.moodLabel,
    }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createJournalEntryAction({
        title,
        content,
        moodScore,
        moodLabel,
        scheduleItemId: scheduleItemId === "NONE" ? null : scheduleItemId,
      });
      if (!res?.error) {
        setTitle("");
        setContent("");
        setScheduleItemId("NONE");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-violet-400" />
            Mood Journal &amp; Notes
          </h1>
          <p className="text-sm text-zinc-400">
            Track daily mood scores, reflections &amp; event-linked takeaways
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-zinc-800 text-zinc-200 px-3 py-1 w-fit"
        >
          <Smile className="mr-1.5 h-3.5 w-3.5 text-violet-400" />
          Avg Mood: {avgMood} / 5
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Mood Entry Composer */}
        <Card className="lg:col-span-2 border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">Log Daily Reflection</CardTitle>
            <CardDescription>Select mood (1–5) and capture notes</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label>Mood Score</Label>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOOD_PRESETS.map((m) => (
                    <button
                      key={m.score}
                      type="button"
                      onClick={() => {
                        setMoodScore(m.score);
                        setMoodLabel(m.label);
                      }}
                      className={`rounded-md border py-2 text-center transition ${
                        moodScore === m.score
                          ? "border-violet-500 bg-violet-500/20 text-violet-200"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                      }`}
                    >
                      <p className="text-sm font-bold">{m.score}</p>
                      <p className="text-[10px] truncate px-0.5">{m.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="j-label">Mood Label</Label>
                  <Input
                    id="j-label"
                    value={moodLabel}
                    onChange={(e) => setMoodLabel(e.target.value)}
                    required
                    className="bg-zinc-950 border-zinc-800 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Linked Event</Label>
                  <Select
                    value={scheduleItemId}
                    onValueChange={setScheduleItemId}
                  >
                    <SelectTrigger className="bg-zinc-950 border-zinc-800 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800">
                      <SelectItem value="NONE">General reflection</SelectItem>
                      {scheduleOptions.map((ev) => (
                        <SelectItem key={ev.id} value={ev.id}>
                          {ev.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="j-title">Headline</Label>
                <Input
                  id="j-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Key takeaway from today..."
                  required
                  className="bg-zinc-950 border-zinc-800"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="j-content">Reflection</Label>
                <Textarea
                  id="j-content"
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="What went well? What would you adjust tomorrow?"
                  required
                  className="bg-zinc-950 border-zinc-800"
                />
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-1.5 h-4 w-4" />
                )}
                Save Journal Entry
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Mood Trend Line Chart */}
        <Card className="lg:col-span-3 border-zinc-800 bg-zinc-900/60">
          <CardHeader>
            <CardTitle className="text-base">Mood Trend</CardTitle>
            <CardDescription>1–5 daily energy &amp; focus trajectory</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#27272a"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke="#71717a"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    stroke="#71717a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#09090b",
                      borderColor: "#27272a",
                      borderRadius: "8px",
                      color: "#f4f4f5",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="mood"
                    name="Mood (1-5)"
                    stroke="#a78bfa"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#a78bfa" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Entries */}
      <div className="grid gap-4">
        {entries.map((entry) => (
          <Card key={entry.id} className="border-zinc-800 bg-zinc-900/60">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{entry.title}</CardTitle>
                  <CardDescription>
                    {new Date(entry.date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {entry.scheduleTitle
                      ? ` • Linked: ${entry.scheduleTitle}`
                      : ""}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-violet-500/15 text-violet-300 border border-violet-500/30">
                    {entry.moodLabel} ({entry.moodScore}/5)
                  </Badge>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        await deleteJournalEntryAction(entry.id);
                        router.refresh();
                      });
                    }}
                    className="text-zinc-600 hover:text-red-400"
                    title="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {entry.content}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
