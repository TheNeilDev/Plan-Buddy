"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { NAV_ITEMS } from "@/lib/navigation";
import type { QuickCreateTab } from "./quick-create-modal";

interface CommandBarProps {
  onOpenQuickCreate: (tab: QuickCreateTab) => void;
}

export function CommandBar({ onOpenQuickCreate }: CommandBarProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full max-w-sm justify-between border-border bg-muted/60 text-muted-foreground hover:bg-sky-50/70 hover:border-sky-200 hover:text-foreground dark:hover:bg-slate-800/80 dark:hover:border-slate-700 font-normal"
      >
        <span className="inline-flex items-center gap-2 truncate">
          <Search className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
          <span className="truncate">Jump to module or quick action...</span>
        </span>
        <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-card px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          Ctrl K
        </kbd>
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a module, page, or quick action..." />
        <CommandList>
          <CommandEmpty>No matching commands found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.href}
                  onSelect={() => {
                    setOpen(false);
                    router.push(item.href);
                  }}
                >
                  <Icon className={`mr-2 h-4 w-4 ${item.iconColor}`} />
                  <span>{item.title}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {item.href}
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Quick Actions">
            <CommandItem
              onSelect={() => {
                setOpen(false);
                onOpenQuickCreate("task");
              }}
            >
              <PlusCircle className="mr-2 h-4 w-4 text-emerald-600" />
              <span>New Task</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                onOpenQuickCreate("schedule");
              }}
            >
              <PlusCircle className="mr-2 h-4 w-4 text-sky-600" />
              <span>New Schedule Event</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                onOpenQuickCreate("expense");
              }}
            >
              <PlusCircle className="mr-2 h-4 w-4 text-teal-600" />
              <span>Log Expense</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                onOpenQuickCreate("journal");
              }}
            >
              <PlusCircle className="mr-2 h-4 w-4 text-amber-600" />
              <span>Write Journal Entry</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
