"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useTaskSources } from "@/features/task-sources/hooks/use-task-sources";
import { CATEGORY_OPTIONS } from "@/features/tasks/constants/category-config";
import type { TaskCategory, TaskFilters } from "@/features/tasks/types";

interface TaskFiltersProps {
  filters: TaskFilters;
  onFiltersChange: (filters: TaskFilters) => void;
}

type StatusValue = "All" | "todo" | "done";

const STATUS_LABELS = { All: "Semua Status", todo: "Belum Selesai", done: "Selesai" };
const CATEGORY_LABELS = [{ value: "all", label: "Semua Kategori" }, ...CATEGORY_OPTIONS];

function getStatusValue(isCompleted: boolean | undefined): StatusValue {
  if (isCompleted === undefined) return "All";
  return isCompleted ? "done" : "todo";
}

export default function TaskFiltersComponent({
  filters,
  onFiltersChange,
}: TaskFiltersProps) {
  const { data: sources } = useTaskSources();
  const sourceOptions = [
    { value: "all", label: "Semua Sumber" },
    { value: "manual", label: "Dibuat di Nabatu" },
    ...(sources ?? []).map(({ id, name }) => ({ value: id, label: name })),
  ];

  return (
    <>
      <Select
        items={STATUS_LABELS}
        value={getStatusValue(filters.is_completed)}
        onValueChange={(value: string | null) =>
          onFiltersChange({
            ...filters,
            is_completed: value === "done" ? true : value === "todo" ? false : undefined,
          })
        }
      >
        <SelectTrigger className="h-9 w-full xl:w-32 rounded-xl text-xs bg-background border-border text-foreground">
          <SelectValue placeholder="Status" />
        </SelectTrigger>

        <SelectContent className="rounded-xl">
          <SelectItem value="All">Semua Status</SelectItem>
          <SelectItem value="todo">Belum Selesai</SelectItem>
          <SelectItem value="done">Selesai</SelectItem>
        </SelectContent>
      </Select>

      <Select
        items={CATEGORY_LABELS}
        value={filters.category && filters.category !== "all" ? filters.category : "all"}
        onValueChange={(value: string | null) =>
          onFiltersChange({
            ...filters,
            category: !value || value === "all" ? undefined : (value as TaskCategory),
          })
        }
      >
        <SelectTrigger className="h-9 w-full xl:w-36 rounded-xl text-xs bg-background border-border text-foreground">
          <SelectValue placeholder="Kategori" />
        </SelectTrigger>

        <SelectContent className="rounded-xl">
          <SelectItem value="all">Semua Kategori</SelectItem>

          {CATEGORY_OPTIONS.map(option => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex items-center gap-2">
                <span className={`size-2 rounded-full ${option.dotColor}`} />
                <span>{option.label}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {(sources?.length ?? 0) > 0 && (
        <Select
          items={sourceOptions}
          value={filters.source_id ?? "all"}
          onValueChange={(value: string | null) =>
            onFiltersChange({
              ...filters,
              source_id: !value || value === "all" ? undefined : value,
            })
          }
        >
          <SelectTrigger
            aria-label="Sumber tugas"
            className="h-9 w-full xl:w-36 rounded-xl text-xs bg-background border-border text-foreground"
          >
            <SelectValue className="min-w-0 truncate" />
          </SelectTrigger>

          <SelectContent className="rounded-xl">
            {sourceOptions.map(option => (
              <SelectItem key={option.value} value={option.value}>
                <span className="truncate">{option.label}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}
