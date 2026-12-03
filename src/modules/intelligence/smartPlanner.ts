import { parseClockToMinutes } from "./conflictDetector";

export interface PlannerTaskInput {
  id: string;
  title: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "TODO" | "IN_PROGRESS" | "DONE";
  mode: "GENERAL" | "STUDY" | "WORK";
  dueDate: Date | null;
  estimatedDurationMinutes: number | null;
  locationName: string | null;
  scheduleItemId: string | null;
}

export interface PlannerScheduleInput {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  estimatedTravelMinutes: number;
}

export interface SmartSlotSuggestion {
  taskId: string;
  taskTitle: string;
  priority: PlannerTaskInput["priority"];
  mode: PlannerTaskInput["mode"];
  durationMinutes: number;
  locationName: string | null;
  suggestedStart: string;
  suggestedEnd: string;
  dayLabel: string;
  reason: string;
  score: number;
}

const PRIORITY_SCORE: Record<PlannerTaskInput["priority"], number> = {
  URGENT: 400,
  HIGH: 300,
  MEDIUM: 200,
  LOW: 100,
};

function scoreTask(task: PlannerTaskInput, now: Date): number {
  let score = PRIORITY_SCORE[task.priority] ?? 100;
  if (task.status === "IN_PROGRESS") score += 45;
  if (task.dueDate) {
    const hoursUntilDue = (task.dueDate.getTime() - now.getTime()) / 3600000;
    if (hoursUntilDue <= 0) score += 160;
    else if (hoursUntilDue <= 24) score += 120;
    else if (hoursUntilDue <= 72) score += 70;
    else score += 20;
  }
  return score;
}

interface TimeInterval {
  startMs: number;
  endMs: number;
}

function findFreeSlotsForDay(
  dayDate: Date,
  workStartMin: number,
  workEndMin: number,
  busyIntervals: TimeInterval[],
  now: Date
): TimeInterval[] {
  const dayStart = new Date(dayDate);
  dayStart.setHours(Math.floor(workStartMin / 60), workStartMin % 60, 0, 0);

  const dayEnd = new Date(dayDate);
  dayEnd.setHours(Math.floor(workEndMin / 60), workEndMin % 60, 0, 0);

  // Round up current time to next 15-minute mark if planning today
  const earliest = new Date(Math.max(dayStart.getTime(), now.getTime()));
  const rem = earliest.getMinutes() % 15;
  if (rem !== 0) {
    earliest.setMinutes(earliest.getMinutes() + (15 - rem), 0, 0);
  } else {
    earliest.setSeconds(0, 0);
  }

  if (earliest.getTime() >= dayEnd.getTime()) {
    return [];
  }

  const relevant = busyIntervals
    .filter(
      (b) => b.endMs > earliest.getTime() && b.startMs < dayEnd.getTime()
    )
    .sort((a, b) => a.startMs - b.startMs);

  const free: TimeInterval[] = [];
  let cursor = earliest.getTime();

  for (const block of relevant) {
    if (block.startMs > cursor) {
      free.push({ startMs: cursor, endMs: Math.min(block.startMs, dayEnd.getTime()) });
    }
    cursor = Math.max(cursor, block.endMs);
  }

  if (cursor < dayEnd.getTime()) {
    free.push({ startMs: cursor, endMs: dayEnd.getTime() });
  }

  return free.filter((slot) => slot.endMs - slot.startMs >= 15 * 60000);
}

export function generateSmartSuggestions(params: {
  tasks: PlannerTaskInput[];
  scheduleItems: PlannerScheduleInput[];
  workingHoursStart?: string;
  workingHoursEnd?: string;
  now?: Date;
  maxSuggestions?: number;
}): SmartSlotSuggestion[] {
  const now = params.now ?? new Date();
  const maxSuggestions = params.maxSuggestions ?? 6;
  const workStartMin = parseClockToMinutes(
    params.workingHoursStart ?? "09:00",
    9 * 60
  );
  const rawWorkEnd = parseClockToMinutes(
    params.workingHoursEnd ?? "18:00",
    18 * 60
  );
  const workEndMin = rawWorkEnd > workStartMin ? rawWorkEnd : 18 * 60;

  const candidateTasks = params.tasks
    .filter((t) => t.status !== "DONE" && !t.scheduleItemId)
    .map((task) => ({ task, score: scoreTask(task, now) }))
    .sort((a, b) => b.score - a.score);

  if (candidateTasks.length === 0) {
    return [];
  }

  // Include travel buffer before scheduled items so auto-scheduled slots avoid tight commutes
  const busyIntervals: TimeInterval[] = params.scheduleItems.map((item) => ({
    startMs:
      item.startTime.getTime() -
      Math.max(0, item.estimatedTravelMinutes) * 60000,
    endMs: item.endTime.getTime() + 5 * 60000,
  }));

  const suggestions: SmartSlotSuggestion[] = [];

  for (const { task, score } of candidateTasks) {
    if (suggestions.length >= maxSuggestions) break;
    const durationMinutes = Math.max(15, task.estimatedDurationMinutes ?? 30);
    const durationMs = durationMinutes * 60000;

    let placed = false;
    for (let dayOffset = 0; dayOffset < 7 && !placed; dayOffset++) {
      const targetDay = new Date(now);
      targetDay.setDate(targetDay.getDate() + dayOffset);

      const slots = findFreeSlotsForDay(
        targetDay,
        workStartMin,
        workEndMin,
        busyIntervals,
        now
      );

      for (const slot of slots) {
        if (slot.endMs - slot.startMs >= durationMs) {
          const start = new Date(slot.startMs);
          const end = new Date(slot.startMs + durationMs);

          // Reserve this suggested interval so consecutive suggestions do not collide
          busyIntervals.push({
            startMs: start.getTime(),
            endMs: end.getTime() + 10 * 60000,
          });

          const dayLabel =
            dayOffset === 0
              ? "Today"
              : dayOffset === 1
                ? "Tomorrow"
                : start.toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  });

          const dueNote = task.dueDate
            ? `Due ${task.dueDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}`
            : "No hard deadline";

          suggestions.push({
            taskId: task.id,
            taskTitle: task.title,
            priority: task.priority,
            mode: task.mode,
            durationMinutes,
            locationName: task.locationName,
            suggestedStart: start.toISOString(),
            suggestedEnd: end.toISOString(),
            dayLabel,
            reason: `${task.priority} priority • ${dueNote} • Fits ${durationMinutes}m open window`,
            score,
          });
          placed = true;
          break;
        }
      }
    }
  }

  return suggestions;
}

export async function getOptionalGeminiBriefing(context: {
  conflictCount: number;
  topSuggestion?: SmartSlotSuggestion;
  openTaskCount: number;
}): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const prompt = `In one concise sentence (max 24 words), summarize today's schedule priority: ${context.openTaskCount} open tasks, ${context.conflictCount} schedule conflicts${
      context.topSuggestion
        ? `, top auto-slot "${context.topSuggestion.taskTitle}" (${context.topSuggestion.dayLabel})`
        : ""
    }.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(3000),
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}
