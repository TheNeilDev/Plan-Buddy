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
  URGENT: "bg-red-500/15 text-red-300 border-red-500/30",
  HIGH: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MEDIUM: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  LOW: "bg-zinc-800 text-zinc-300 border-zinc-700",
};

const STATUS_STYLES: Record<string, string> = {
  DONE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  IN_PROGRESS: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  TODO: "bg-zinc-800 text-zinc-300 border-zinc-700",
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
            className="-ml-3 h-8 text-zinc-300"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Task
            <ArrowUpDown className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div className="space-y-0.5 max-w-md">
            <p className="font-medium text-zinc-100">{row.original.title}</p>
            {row.original.description && (
              <p className="text-xs text-zinc-400 line-clamp-1">
                {row.original.description}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-zinc-500">
              {row.original.goalTitle && (
                <span>Goal: {row.original.goalTitle}</span>
              )}
              {row.original.locationName && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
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
          <Badge variant="outline" className="border-zinc-700 text-zinc-300">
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
            <span className="inline-flex items-center gap-1 text-xs text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              {row.original.estimatedDurationMinutes}m
            </span>
          ) : (
            <span className="text-xs text-zinc-500">—</span>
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
          className="max-w-xs bg-zinc-900 border-zinc-800"
        />
        <div className="flex items-center gap-1.5">
          {["ALL", "GENERAL", "WORK", "STUDY"].map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={modeFilter === mode ? "default" : "outline"}
              className={
                modeFilter === mode
                  ? ""
                  : "border-zinc-800 bg-zinc-900 text-zinc-400"
              }
              onClick={() => setModeFilter(mode)}
            >
              {mode}
            </Button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="border-zinc-800">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className="text-zinc-400">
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
                  className="border-zinc-800/80 hover:bg-zinc-900/80"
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
                  className="h-24 text-center text-zinc-500"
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
