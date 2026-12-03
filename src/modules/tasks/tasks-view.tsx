"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  LayoutGrid,
  List,
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Plus,
  Clock,
  MapPin,
  Trash2,
  Loader2,
} from "lucide-react";
import { TaskMode, TaskPriority, TaskStatus } from "@prisma/client";
import {
  createTaskAction,
  updateTaskStatusAction,
  deleteTaskAction,
} from "./actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface TaskItemDTO {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  mode: TaskMode;
  dueDate: string | null;
  estimatedDurationMinutes: number | null;
  locationName: string | null;
  goalId: string | null;
  goalTitle: string | null;
}

interface TasksViewProps {
  tasks: TaskItemDTO[];
  goals: Array<{ id: string; title: string }>;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  URGENT: "bg-red-500/15 text-red-300 border-red-500/30",
  HIGH: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MEDIUM: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  LOW: "bg-zinc-800 text-zinc-300 border-zinc-700",
};

const POMODORO_PRESETS = {
  focus: { label: "Focus (25m)", seconds: 25 * 60 },
  short: { label: "Short Break (5m)", seconds: 5 * 60 },
  long: { label: "Long Break (15m)", seconds: 15 * 60 },
} as const;

type PomodoroPresetKey = keyof typeof POMODORO_PRESETS;

export function TasksView({ tasks, goals }: TasksViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Filters & view state
  const [layout, setLayout] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");

  // Focus Mode / Pomodoro state
  const [focusOpen, setFocusOpen] = useState(true);
  const [activeTaskId, setActiveTaskId] = useState<string>(
    () => tasks.find((t) => t.status !== "DONE")?.id ?? ""
  );
  const [preset, setPreset] = useState<PomodoroPresetKey>("focus");
  const [secondsLeft, setSecondsLeft] = useState<number>(
    POMODORO_PRESETS.focus.seconds
  );
  const [timerRunning, setTimerRunning] = useState(false);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>("MEDIUM");
  const [newMode, setNewMode] = useState<TaskMode>("GENERAL");
  const [newDue, setNewDue] = useState("");
  const [newDuration, setNewDuration] = useState("30");
  const [newLocation, setNewLocation] = useState("");
  const [newGoalId, setNewGoalId] = useState("NONE");

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (modeFilter !== "ALL" && t.mode !== modeFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter) return false;
      if (
        search.trim() &&
        !t.title.toLowerCase().includes(search.toLowerCase()) &&
        !(t.goalTitle ?? "").toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, modeFilter, priorityFilter, search]);

  const activeFocusTask = tasks.find((t) => t.id === activeTaskId) ?? null;

  function selectPreset(nextPreset: PomodoroPresetKey) {
    setTimerRunning(false);
    setPreset(nextPreset);
    setSecondsLeft(POMODORO_PRESETS[nextPreset].seconds);
  }

  function startFocusOnTask(taskId: string) {
    setActiveTaskId(taskId);
    setFocusOpen(true);
    setPreset("focus");
    setSecondsLeft(POMODORO_PRESETS.focus.seconds);
    setTimerRunning(true);
  }

  function handleStatusChange(id: string, status: TaskStatus) {
    startTransition(async () => {
      await updateTaskStatusAction({ id, status });
      router.refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteTaskAction(id);
      router.refresh();
    });
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createTaskAction({
        title: newTitle,
        description: newDesc || null,
        priority: newPriority,
        mode: newMode,
        dueDate: newDue ? new Date(newDue).toISOString() : null,
        estimatedDurationMinutes: Number(newDuration) || 30,
        locationName: newLocation || null,
        goalId: newGoalId === "NONE" ? null : newGoalId,
      });
      if (!res?.error) {
        setNewTitle("");
        setNewDesc("");
        setNewLocation("");
        setCreateOpen(false);
        router.refresh();
      }
    });
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const totalPresetSeconds = POMODORO_PRESETS[preset].seconds;
  const progressPct = Math.round(
    ((totalPresetSeconds - secondsLeft) / totalPresetSeconds) * 100
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 flex items-center gap-2">
            <CheckSquare className="h-6 w-6 text-indigo-400" />
            Tasks &amp; Focus Mode
          </h1>
          <p className="text-sm text-zinc-400">
            Kanban &amp; list execution across General, Work, and Study modes
            with integrated Pomodoro timer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant={focusOpen ? "secondary" : "outline"}
            className="border-zinc-800 gap-1.5"
            onClick={() => setFocusOpen((v) => !v)}
          >
            <Timer className="h-4 w-4 text-indigo-400" />
            {focusOpen ? "Hide Focus Mode" : "Study/Work Focus Mode"}
          </Button>

          <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
            <Button
              size="sm"
              variant={layout === "kanban" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs gap-1"
              onClick={() => setLayout("kanban")}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Kanban
            </Button>
            <Button
              size="sm"
              variant={layout === "list" ? "secondary" : "ghost"}
              className="h-7 px-2.5 text-xs gap-1"
              onClick={() => setLayout("list")}
            >
              <List className="h-3.5 w-3.5" />
              List
            </Button>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1.5 h-4 w-4" />
                New Task
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg border-zinc-800 bg-zinc-950 text-zinc-100">
              <DialogHeader>
                <DialogTitle>Create Task</DialogTitle>
                <DialogDescription>
                  Link to a goal, set study/work mode, and estimate duration.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="t-title">Title</Label>
                  <Input
                    id="t-title"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Finish consensus protocol notes"
                    required
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1.5">
                    <Label>Priority</Label>
                    <Select
                      value={newPriority}
                      onValueChange={(v) => setNewPriority(v as TaskPriority)}
                    >
                      <SelectTrigger className="bg-zinc-900 border-zinc-800">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        <SelectItem value="LOW">LOW</SelectItem>
                        <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                        <SelectItem value="HIGH">HIGH</SelectItem>
                        <SelectItem value="URGENT">URGENT</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mode</Label>
                    <Select
                      value={newMode}
                      onValueChange={(v) => setNewMode(v as TaskMode)}
                    >
                      <SelectTrigger className="bg-zinc-900 border-zinc-800">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        <SelectItem value="GENERAL">GENERAL</SelectItem>
                        <SelectItem value="WORK">WORK</SelectItem>
                        <SelectItem value="STUDY">STUDY</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="t-dur">Duration (m)</Label>
                    <Input
                      id="t-dur"
                      type="number"
                      min={5}
                      value={newDuration}
                      onChange={(e) => setNewDuration(e.target.value)}
                      className="bg-zinc-900 border-zinc-800"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="t-due">Due Date</Label>
                    <Input
                      id="t-due"
                      type="date"
                      value={newDue}
                      onChange={(e) => setNewDue(e.target.value)}
                      className="bg-zinc-900 border-zinc-800"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Goal (optional)</Label>
                    <Select value={newGoalId} onValueChange={setNewGoalId}>
                      <SelectTrigger className="bg-zinc-900 border-zinc-800">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        <SelectItem value="NONE">No linked goal</SelectItem>
                        {goals.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {g.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="t-loc">Location (optional)</Label>
                  <Input
                    id="t-loc"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="Home Office / North Campus"
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="t-desc">Notes</Label>
                  <Textarea
                    id="t-desc"
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="bg-zinc-900 border-zinc-800"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Task
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Study/Work Pomodoro Focus Mode */}
      {focusOpen && (
        <Card className="border-indigo-500/30 bg-gradient-to-br from-indigo-950/30 via-zinc-900/80 to-zinc-950">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Timer className="h-4 w-4 text-indigo-400" />
                  Study &amp; Work Focus Mode
                </CardTitle>
                <CardDescription>
                  Bind a Pomodoro session directly to your active task
                </CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                {(Object.keys(POMODORO_PRESETS) as PomodoroPresetKey[]).map(
                  (key) => (
                    <Button
                      key={key}
                      size="sm"
                      variant={preset === key ? "default" : "outline"}
                      className={
                        preset === key
                          ? "h-7 text-xs"
                          : "h-7 text-xs border-zinc-800 bg-zinc-900 text-zinc-300"
                      }
                      onClick={() => selectPreset(key)}
                    >
                      {POMODORO_PRESETS[key].label}
                    </Button>
                  )
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <Label className="text-xs text-zinc-400">Active Focus Task</Label>
                <Select value={activeTaskId} onValueChange={setActiveTaskId}>
                  <SelectTrigger className="bg-zinc-950 border-zinc-800">
                    <SelectValue placeholder="Choose a task to focus on..." />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-950 border-zinc-800">
                    {tasks
                      .filter((t) => t.status !== "DONE")
                      .map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          [{t.mode}] {t.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {activeFocusTask && (
                  <p className="text-xs text-zinc-400 truncate">
                    {activeFocusTask.priority} priority •{" "}
                    {activeFocusTask.estimatedDurationMinutes ?? 30}m est.
                    {activeFocusTask.goalTitle
                      ? ` • Goal: ${activeFocusTask.goalTitle}`
                      : ""}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-4xl font-mono font-bold tracking-tight text-zinc-50 tabular-nums">
                  {mm}:{ss}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="gap-1.5"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="h-4 w-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> Start
                      </>
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    className="border-zinc-800 bg-zinc-900"
                    onClick={() => selectPreset(preset)}
                    aria-label="Reset timer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  {activeFocusTask && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={isPending}
                      onClick={() => {
                        setTimerRunning(false);
                        handleStatusChange(activeFocusTask.id, "DONE");
                      }}
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-400" />
                      Mark Done
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Input
          placeholder="Search tasks or linked goals..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs bg-zinc-900 border-zinc-800"
        />
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            {["ALL", "GENERAL", "WORK", "STUDY"].map((m) => (
              <Button
                key={m}
                size="sm"
                variant={modeFilter === m ? "default" : "outline"}
                className={
                  modeFilter === m
                    ? "h-7 text-xs"
                    : "h-7 text-xs border-zinc-800 bg-zinc-900 text-zinc-400"
                }
                onClick={() => setModeFilter(m)}
              >
                {m}
              </Button>
            ))}
          </div>
          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-36 h-8 bg-zinc-900 border-zinc-800 text-xs">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-950 border-zinc-800">
              <SelectItem value="ALL">All Priorities</SelectItem>
              <SelectItem value="URGENT">URGENT</SelectItem>
              <SelectItem value="HIGH">HIGH</SelectItem>
              <SelectItem value="MEDIUM">MEDIUM</SelectItem>
              <SelectItem value="LOW">LOW</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KANBAN BOARD */}
      {layout === "kanban" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {(["TODO", "IN_PROGRESS", "DONE"] as TaskStatus[]).map((statusCol) => {
            const colTasks = filteredTasks.filter((t) => t.status === statusCol);
            return (
              <Card key={statusCol} className="border-zinc-800 bg-zinc-900/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold text-zinc-200">
                      {statusCol.replace("_", " ")}
                    </CardTitle>
                    <Badge variant="secondary" className="bg-zinc-800 text-zinc-300">
                      {colTasks.length}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {colTasks.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-6 text-center">
                      No tasks in this column
                    </p>
                  ) : (
                    colTasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-zinc-100 leading-snug">
                            {task.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleDelete(task.id)}
                            className="text-zinc-600 hover:text-red-400 shrink-0"
                            title="Delete task"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {task.description && (
                          <p className="text-xs text-zinc-400 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              PRIORITY_STYLES[task.priority]
                            }`}
                          >
                            {task.priority}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[10px] border-zinc-700 text-zinc-300"
                          >
                            {task.mode}
                          </Badge>
                          {task.estimatedDurationMinutes && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                              <Clock className="h-3 w-3" />
                              {task.estimatedDurationMinutes}m
                            </span>
                          )}
                          {task.locationName && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                              <MapPin className="h-3 w-3" />
                              {task.locationName}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-zinc-800/80">
                          <div className="flex items-center gap-1">
                            {statusCol !== "TODO" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-[11px] text-zinc-400"
                                onClick={() =>
                                  handleStatusChange(task.id, "TODO")
                                }
                              >
                                To Do
                              </Button>
                            )}
                            {statusCol !== "IN_PROGRESS" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-[11px] text-indigo-300"
                                onClick={() =>
                                  handleStatusChange(task.id, "IN_PROGRESS")
                                }
                              >
                                In Progress
                              </Button>
                            )}
                            {statusCol !== "DONE" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-[11px] text-emerald-300"
                                onClick={() =>
                                  handleStatusChange(task.id, "DONE")
                                }
                              >
                                Done
                              </Button>
                            )}
                          </div>
                          {statusCol !== "DONE" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-6 px-2 text-[11px] border-zinc-700"
                              onClick={() => startFocusOnTask(task.id)}
                            >
                              Focus
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <Card className="border-zinc-800 bg-zinc-900/50">
          <CardContent className="p-0 divide-y divide-zinc-800/80">
            {filteredTasks.length === 0 ? (
              <p className="text-sm text-zinc-500 py-8 text-center">
                No tasks match your filters.
              </p>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-medium text-sm ${
                          task.status === "DONE"
                            ? "line-through text-zinc-500"
                            : "text-zinc-100"
                        }`}
                      >
                        {task.title}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          PRIORITY_STYLES[task.priority]
                        }`}
                      >
                        {task.priority}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-zinc-700 text-zinc-300"
                      >
                        {task.mode}
                      </Badge>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {task.goalTitle ? `Goal: ${task.goalTitle} • ` : ""}
                      {task.estimatedDurationMinutes ?? 30}m
                      {task.dueDate
                        ? ` • Due ${new Date(task.dueDate).toLocaleDateString(
                            "en-US",
                            { month: "short", day: "numeric" }
                          )}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={task.status}
                      onValueChange={(v) =>
                        handleStatusChange(task.id, v as TaskStatus)
                      }
                    >
                      <SelectTrigger className="w-32 h-8 bg-zinc-950 border-zinc-800 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        <SelectItem value="TODO">TODO</SelectItem>
                        <SelectItem value="IN_PROGRESS">IN PROGRESS</SelectItem>
                        <SelectItem value="DONE">DONE</SelectItem>
                      </SelectContent>
                    </Select>
                    {task.status !== "DONE" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs border-zinc-800"
                        onClick={() => startFocusOnTask(task.id)}
                      >
                        Focus
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-zinc-500 hover:text-red-400"
                      onClick={() => handleDelete(task.id)}
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
