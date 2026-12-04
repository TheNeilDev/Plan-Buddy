"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle light and dark mode"
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "border-amber-200 bg-amber-100/80 hover:bg-amber-100",
        "dark:border-sky-800 dark:bg-slate-800 dark:hover:bg-slate-700",
        className
      )}
    >
      <Sun className="ml-1.5 h-3.5 w-3.5 text-amber-500 transition-opacity dark:opacity-40" />
      <Moon className="ml-auto mr-1.5 h-3.5 w-3.5 text-slate-400 transition-opacity dark:text-sky-300" />
      <span
        className={cn(
          "pointer-events-none absolute left-0.5 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200",
          "translate-x-0 dark:translate-x-6 dark:bg-sky-500"
        )}
      >
        <Sun className="h-3.5 w-3.5 text-orange-500 dark:hidden" />
        <Moon className="hidden h-3.5 w-3.5 text-white dark:block" />
      </span>
    </button>
  );
}
