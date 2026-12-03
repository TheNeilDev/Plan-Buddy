export interface ScheduleConflict {
  id: string;
  type: "OVERLAP" | "TIGHT_COMMUTE" | "OVER_SCHEDULED";
  severity: "HIGH" | "MEDIUM";
  title: string;
  message: string;
  firstItemId: string;
  secondItemId: string;
  firstTitle: string;
  secondTitle: string;
  gapMinutes: number;
  requiredTravelMinutes: number;
  time: string;
}

export interface ConflictCandidate {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  locationName: string | null;
  estimatedTravelMinutes: number;
}

export interface ConflictDetectionOptions {
  workingHoursStart?: string;
  workingHoursEnd?: string;
  maxDailyScheduledMinutes?: number;
}

export function parseClockToMinutes(clock = "09:00", fallbackMinutes = 540): number {
  const [hStr, mStr] = clock.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMinutes;
  return Math.max(0, Math.min(24 * 60, h * 60 + m));
}

export function getDailyCapacityMinutes(options?: ConflictDetectionOptions): number {
  if (options?.maxDailyScheduledMinutes && options.maxDailyScheduledMinutes > 0) {
    return options.maxDailyScheduledMinutes;
  }
  const start = parseClockToMinutes(options?.workingHoursStart ?? "09:00", 9 * 60);
  const end = parseClockToMinutes(options?.workingHoursEnd ?? "18:00", 18 * 60);
  return end > start ? end - start : 9 * 60;
}

function localDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function detectScheduleConflicts(
  items: ConflictCandidate[],
  options?: ConflictDetectionOptions
): ScheduleConflict[] {
  const sorted = [...items].sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime()
  );
  const conflicts: ScheduleConflict[] = [];
  const seenPairs = new Set<string>();

  // 1. Check all overlapping pairs (catches 3+ concurrent blocks too)
  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    for (let j = i + 1; j < sorted.length; j++) {
      const next = sorted[j];
      if (next.startTime.getTime() >= current.endTime.getTime()) {
        break;
      }
      const overlapMinutes = Math.round(
        (Math.min(current.endTime.getTime(), next.endTime.getTime()) -
          next.startTime.getTime()) /
          60000
      );
      if (overlapMinutes > 0) {
        const pairKey = `${current.id}:${next.id}`;
        seenPairs.add(pairKey);
        conflicts.push({
          id: `overlap-${current.id}-${next.id}`,
          type: "OVERLAP",
          severity: "HIGH",
          title: "Direct Schedule Overlap",
          message: `"${current.title}" overlaps with "${next.title}" by ${overlapMinutes} min.`,
          firstItemId: current.id,
          secondItemId: next.id,
          firstTitle: current.title,
          secondTitle: next.title,
          gapMinutes: -overlapMinutes,
          requiredTravelMinutes: next.estimatedTravelMinutes,
          time: next.startTime.toISOString(),
        });
      }
    }
  }

  // 2. Check consecutive transitions for tight commutes
  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];
    if (seenPairs.has(`${current.id}:${next.id}`)) continue;

    const gapMinutes = Math.round(
      (next.startTime.getTime() - current.endTime.getTime()) / 60000
    );

    if (gapMinutes < 0) continue;

    const differentLocation =
      Boolean(current.locationName) &&
      Boolean(next.locationName) &&
      current.locationName !== next.locationName;

    if (
      next.estimatedTravelMinutes > 0 &&
      gapMinutes < next.estimatedTravelMinutes &&
      (differentLocation || gapMinutes < next.estimatedTravelMinutes)
    ) {
      conflicts.push({
        id: `commute-${current.id}-${next.id}`,
        type: "TIGHT_COMMUTE",
        severity: "MEDIUM",
        title: "Tight Commute Window",
        message: `Only ${gapMinutes} min between "${current.title}" (${
          current.locationName ?? "Previous location"
        }) and "${next.title}" (${
          next.locationName ?? "Next location"
        }), which requires ${next.estimatedTravelMinutes} min travel.`,
        firstItemId: current.id,
        secondItemId: next.id,
        firstTitle: current.title,
        secondTitle: next.title,
        gapMinutes,
        requiredTravelMinutes: next.estimatedTravelMinutes,
        time: next.startTime.toISOString(),
      });
    }
  }

  // 3. Check daily over-scheduling against configured capacity
  const dailyCapacity = getDailyCapacityMinutes(options);
  const dailyMinutes = new Map<string, { minutes: number; first: ConflictCandidate }>();

  for (const item of sorted) {
    const key = localDayKey(item.startTime);
    const dur = Math.max(
      0,
      Math.round((item.endTime.getTime() - item.startTime.getTime()) / 60000)
    );
    const prev = dailyMinutes.get(key);
    if (prev) {
      prev.minutes += dur;
    } else {
      dailyMinutes.set(key, { minutes: dur, first: item });
    }
  }

  for (const [dayKey, info] of dailyMinutes.entries()) {
    if (info.minutes > dailyCapacity) {
      const hoursScheduled = (info.minutes / 60).toFixed(1);
      const hoursCap = (dailyCapacity / 60).toFixed(1);
      conflicts.push({
        id: `overscheduled-${dayKey}`,
        type: "OVER_SCHEDULED",
        severity: "MEDIUM",
        title: "Daily Capacity Exceeded",
        message: `${dayKey} has ${hoursScheduled}h scheduled across events, exceeding your ${hoursCap}h daily capacity.`,
        firstItemId: info.first.id,
        secondItemId: info.first.id,
        firstTitle: info.first.title,
        secondTitle: dayKey,
        gapMinutes: dailyCapacity - info.minutes,
        requiredTravelMinutes: 0,
        time: info.first.startTime.toISOString(),
      });
    }
  }

  return conflicts;
}

export function previewScheduleConflicts(
  existingItems: ConflictCandidate[],
  candidate: Omit<ConflictCandidate, "id"> & { id?: string },
  options?: ConflictDetectionOptions
): ScheduleConflict[] {
  const candidateId = candidate.id ?? "__preview_candidate__";
  const filtered = existingItems.filter((item) => item.id !== candidateId);
  const all = [
    ...filtered,
    {
      ...candidate,
      id: candidateId,
    },
  ];
  const allConflicts = detectScheduleConflicts(all, options);
  const candidateDay = localDayKey(candidate.startTime);
  return allConflicts.filter(
    (c) =>
      c.firstItemId === candidateId ||
      c.secondItemId === candidateId ||
      (c.type === "OVER_SCHEDULED" && c.id === `overscheduled-${candidateDay}`)
  );
}
