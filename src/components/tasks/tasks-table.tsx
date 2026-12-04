"use client";

import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowUpDown, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  mode: string;
  dueDate: string | null;
  estimatedDurationMinutes: number | null;
  locationName: string | null;
  goalTitle: string | null;
}

const PRIORITY_STYLES: Record<string, string> = {
  URGENT: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  HIGH: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30",
  MEDIUM: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  LOW: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const STATUS_STYLES: Record<string, string> = {
  DONE: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  IN_PROGRESS: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
  TODO: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export function TasksTable({ data }: { data: TaskRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("ALL");

  const filteredData = useMemo(() => {
    return data.filter((t) => {
      const matchesMode = modeFilter === "ALL" || t.mode === modeFilter;
      const matchesQuery =
        !search.trim() ||
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        (t.goalTitle ?? "").toLowerCase().includes(search.toLowerCase());
      return matchesMode && matchesQuery;
    });
  }, [data, modeFilter, search]);

  const columns = useMemo<ColumnDef<TaskRow>[]>(
    () => [
      {
        accessorKey: "title",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 h-8 text-foreground"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Task
            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="space-y-0.5 max-w-md">
            <p className="font-medium text-foreground">{row.original.title}</p>
            {row.original.description && (
              <p className="text-xs text-muted-foreground line-clamp-1">
                {row.original.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-muted-foreground">
              {row.original.goalTitle && (
                <span>Goal: {row.original.goalTitle}</span>
              )}
              {row.original.locationName && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-orange-500 dark:text-orange-400" />
                  {row.original.locationName}
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "mode",
        header: "Mode",
        cell: ({ row }) => (
          <Badge variant="outline" className="border-border bg-muted/50 text-foreground">
            {row.original.mode}
          </Badge>
        ),
      },
      {
        accessorKey: "priority",
        header: "Priority",
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={PRIORITY_STYLES[row.original.priority] ?? ""}
          >
            {row.original.priority}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className={STATUS_STYLES[row.original.status] ?? ""}
          >
            {row.original.status.replace("_", " ")}
          </Badge>
        ),
      },
      {
        accessorKey: "estimatedDurationMinutes",
        header: "Estimate",
        cell: ({ row }) =>
          row.original.estimatedDurationMinutes ? (
            <span className="inline-flex items-center gap-1 text-xs text-foreground">
              <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              {row.original.estimatedDurationMinutes}m
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Input
          placeholder="Filter tasks or goals..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs bg-card border-border"
        />
        <div className="flex items-center gap-1.5">
          {["ALL", "GENERAL", "WORK", "STUDY"].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={modeFilter === mode ? "default" : "outline"}
              className={
                modeFilter === mode
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              }
              onClick={() => setModeFilter(mode)}
            >
              {mode}
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="border-border bg-muted/40">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="text-muted-foreground">
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="border-border/60 hover:bg-muted/40"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  No tasks match your filter.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
