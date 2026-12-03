export interface LocationTaskItem {
  id: string;
  title: string;
  locationName: string | null;
  mode: string;
  priority: string;
  estimatedDurationMinutes: number | null;
}

export interface LocationEventItem {
  id: string;
  title: string;
  locationName: string | null;
  category: string;
  startTime: Date;
}

export interface LocationBatchGroup {
  locationKey: string;
  locationLabel: string;
  tasks: Array<{
    id: string;
    title: string;
    mode: string;
    priority: string;
    estimatedDurationMinutes: number | null;
  }>;
  events: Array<{
    id: string;
    title: string;
    category: string;
    startTime: string;
  }>;
  totalItems: number;
  isBatchOpportunity: boolean;
}

function normalizeLocation(raw: string): { key: string; label: string } {
  const cleaned = raw.trim();
  const lower = cleaned.toLowerCase();

  // Group common nearby corridors/hubs cleanly
  if (lower.includes("hq") || lower.includes("market st") || lower.includes("downtown")) {
    return { key: "downtown-hq", label: "Downtown / HQ Corridor" };
  }
  if (lower.includes("north campus") || lower.includes("north hall") || lower.includes("university")) {
    return { key: "north-campus", label: "North Campus" };
  }
  if (lower.includes("valencia") || lower.includes("mission")) {
    return { key: "mission-valencia", label: "Mission / Valencia" };
  }
  if (lower.includes("home")) {
    return { key: "home-office", label: "Home Office" };
  }

  return { key: lower, label: cleaned };
}

export function groupItemsByLocation(
  tasks: LocationTaskItem[],
  events: LocationEventItem[]
): LocationBatchGroup[] {
  const groups = new Map<string, LocationBatchGroup>();

  const ensureGroup = (rawLocation: string) => {
    const { key, label } = normalizeLocation(rawLocation);
    let group = groups.get(key);
    if (!group) {
      group = {
        locationKey: key,
        locationLabel: label,
        tasks: [],
        events: [],
        totalItems: 0,
        isBatchOpportunity: false,
      };
      groups.set(key, group);
    }
    return group;
  };

  for (const task of tasks) {
    if (!task.locationName?.trim()) continue;
    const group = ensureGroup(task.locationName);
    group.tasks.push({
      id: task.id,
      title: task.title,
      mode: task.mode,
      priority: task.priority,
      estimatedDurationMinutes: task.estimatedDurationMinutes,
    });
    group.totalItems += 1;
  }

  for (const event of events) {
    if (!event.locationName?.trim()) continue;
    const group = ensureGroup(event.locationName);
    group.events.push({
      id: event.id,
      title: event.title,
      category: event.category,
      startTime: event.startTime.toISOString(),
    });
    group.totalItems += 1;
  }

  return Array.from(groups.values())
    .map((g) => ({
      ...g,
      isBatchOpportunity: g.totalItems >= 2,
    }))
    .sort((a, b) => b.totalItems - a.totalItems);
}
