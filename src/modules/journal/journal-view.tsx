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
import { useTheme } from "@/components/theme-provider";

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
  const { theme } = useTheme();
  const isDark = theme === "dark";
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
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
              <BookOpen className="h-5 w-5" />
            </span>
            Mood Journal &amp; Notes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track daily mood scores, reflections &amp; event-linked takeaways
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 px-3 py-1 w-fit font-medium"
        >
          <Smile className="mr-1.5 h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          Avg Mood: {avgMood} / 5
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Mood Entry Composer */}
        <Card className="lg:col-span-2 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-base text-foreground">Log Daily Reflection</CardTitle>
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
                          ? "border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-500 dark:bg-amber-500/20 dark:text-amber-200 shadow-2xs"
                          : "border-border bg-muted/50 text-muted-foreground hover:border-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10"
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
                    className="bg-card border-border text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Linked Event</Label>
                  <Select
                    value={scheduleItemId}
                    onValueChange={setScheduleItemId}
                  >
                    <SelectTrigger className="bg-card border-border text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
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
                />
              </div>

              <Button type="submit" variant="warm" className="w-full" disabled={isPending}>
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
        <Card className="lg:col-span-3 border-border bg-card shadow-xs">
          <CardHeader>
            <CardTitle className="text-base text-foreground">Mood Trend</CardTitle>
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
                    stroke={isDark ? "#334155" : "#e2e8f0"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#0f172a" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "10px",
                      color: isDark ? "#f8fafc" : "#0f172a",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="mood"
                    name="Mood (1-5)"
                    stroke="#ea7b24"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#ea7b24" }}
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
          <Card key={entry.id} className="border-border bg-card shadow-xs">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base text-foreground">{entry.title}</CardTitle>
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
                  <Badge className="bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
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
                    className="text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400"
                    title="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">
                {entry.content}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
