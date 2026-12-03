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
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    description: "Unified Life OS command center",
  },
  {
    title: "Life Calendar",
    href: "/calendar",
    icon: CalendarDays,
    description: "14-day schedule, locations & commute blocks",
  },
  {
    title: "Smart Planner",
    href: "/planner",
    icon: Sparkles,
    description: "Conflict & tight-commute detection",
  },
  {
    title: "Tasks & Focus",
    href: "/tasks",
    icon: CheckSquare,
    description: "Work, study & general task execution",
  },
  {
    title: "Event Planner",
    href: "/events",
    icon: PartyPopper,
    description: "Guests, checklists, venues & sub-schedules",
  },
  {
    title: "Goals & Habits",
    href: "/goals",
    icon: Target,
    description: "Milestones, streaks & 14-day consistency",
  },
  {
    title: "Finance",
    href: "/finance",
    icon: Wallet,
    description: "Monthly budgets & expense tracking",
  },
  {
    title: "People",
    href: "/people",
    icon: Users,
    description: "Contacts, birthdays & linked events",
  },
  {
    title: "Journal & Notes",
    href: "/journal",
    icon: BookOpen,
    description: "Mood logs & daily reflections",
  },
];
