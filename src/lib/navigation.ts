import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  CheckSquare,
  PartyPopper,
  Target,
  Wallet,
  Users,
  BookOpen,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  description: string;
  iconColor: string;
  activeBg: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    description: "Unified Life OS command center",
    iconColor: "text-blue-600 dark:text-blue-400",
    activeBg: "bg-blue-50 text-blue-900 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-200 dark:border-blue-500/30",
  },
  {
    title: "Life Calendar",
    href: "/calendar",
    icon: CalendarDays,
    description: "14-day schedule, locations & commute blocks",
    iconColor: "text-sky-600 dark:text-sky-400",
    activeBg: "bg-sky-50 text-sky-900 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-500/30",
  },
  {
    title: "Smart Planner",
    href: "/planner",
    icon: Sparkles,
    description: "Conflict & tight-commute detection",
    iconColor: "text-violet-600 dark:text-violet-400",
    activeBg: "bg-violet-50 text-violet-900 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:border-violet-500/30",
  },
  {
    title: "Tasks & Focus",
    href: "/tasks",
    icon: CheckSquare,
    description: "Work, study & general task execution",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    activeBg: "bg-emerald-50 text-emerald-900 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-500/30",
  },
  {
    title: "Event Planner",
    href: "/events",
    icon: PartyPopper,
    description: "Guests, checklists, venues & sub-schedules",
    iconColor: "text-orange-600 dark:text-orange-400",
    activeBg: "bg-orange-50 text-orange-900 border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-200 dark:border-orange-500/30",
  },
  {
    title: "Goals & Habits",
    href: "/goals",
    icon: Target,
    description: "Milestones, streaks & 14-day consistency",
    iconColor: "text-rose-600 dark:text-rose-400",
    activeBg: "bg-rose-50 text-rose-900 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-500/30",
  },
  {
    title: "Finance",
    href: "/finance",
    icon: Wallet,
    description: "Monthly budgets & expense tracking",
    iconColor: "text-teal-600 dark:text-teal-400",
    activeBg: "bg-teal-50 text-teal-900 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-200 dark:border-teal-500/30",
  },
  {
    title: "People",
    href: "/people",
    icon: Users,
    description: "Contacts, birthdays & linked events",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    activeBg: "bg-indigo-50 text-indigo-900 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-500/30",
  },
  {
    title: "Journal & Notes",
    href: "/journal",
    icon: BookOpen,
    description: "Mood logs & daily reflections",
    iconColor: "text-amber-600 dark:text-amber-400",
    activeBg: "bg-amber-50 text-amber-900 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:border-amber-500/30",
  },
];
