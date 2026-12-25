"use client";

import Link from "next/link";
import { Plus, RefreshCw, Sheet } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TaskFilters } from "@/features/tasks/types";

import TaskCalendarNavigation from "./task-calendar-navigation";
import TaskFiltersComponent from "./task-filters";
import TaskSearch from "./task-search";
import TaskViewToggle from "./task-view-toggle";
import { useSearchWidthAnimation } from "./use-search-width-animation";

export type TaskView = "list" | "calendar";

export interface TaskToolbarProps {
  view: TaskView;
  onViewChange: (view: TaskView) => void;
  filters: TaskFilters;
  onFiltersChange: (filters: TaskFilters) => void;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onCreateTask: () => void;
  currentMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onSyncGoogle?: () => void;
  isSyncingGoogle?: boolean;
}

export default function TaskToolbar({
  view,
  onViewChange,
  filters,
  onFiltersChange,
  searchTerm,
  onSearchChange,
  onCreateTask,
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSyncGoogle,
  isSyncingGoogle = false,
}: TaskToolbarProps) {
  const { searchRef, prepareAnimation } = useSearchWidthAnimation(view);

  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card/60 px-3 py-2.5 backdrop-blur-sm">
      {/* Kiri: Toggle View + Search / Navigasi Kalender */}
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        <TaskViewToggle
          view={view}
          onViewChange={onViewChange}
          onBeforeChange={prepareAnimation}
        />

        <div aria-hidden="true" className="hidden sm:block h-5 w-px bg-border/60" />

        {view === "list" ? (
          <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
            <TaskSearch
              searchTerm={searchTerm}
              onSearchChange={onSearchChange}
              searchRef={searchRef}
              className="flex-1 min-w-[180px]"
            />
            <TaskFiltersComponent filters={filters} onFiltersChange={onFiltersChange} />
          </div>
        ) : (
          <TaskCalendarNavigation
            currentMonth={currentMonth}
            onPrevMonth={onPrevMonth}
            onNextMonth={onNextMonth}
            onToday={onToday}
          />
        )}
      </div>

      {/* Kanan: Aksi Utama (Sinkron Google & Tambah Tugas) */}
      <div className="flex items-center justify-end gap-2 shrink-0 border-t border-border/50 pt-2.5 md:border-t-0 md:pt-0">
        <Link
          href="/tasks/integrations"
          title="Impor tugas dari Google Sheets"
          aria-label="Sumber tugas"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "h-9 rounded-full border border-border/60 bg-background/60 px-3.5 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          )}
        >
          <Sheet className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Sumber</span>
        </Link>

        {onSyncGoogle && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onSyncGoogle}
            disabled={isSyncingGoogle}
            className="h-9 rounded-full border border-border/60 bg-background/60 px-3.5 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer"
            title="Tarik & sinkronkan event dari Google Calendar"
          >
            <RefreshCw
              className={cn("size-3.5 shrink-0", isSyncingGoogle && "animate-spin")}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
              {isSyncingGoogle ? "Menyinkronkan..." : "Sinkron"}
            </span>
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          onClick={onCreateTask}
          className="h-9 rounded-full bg-foreground text-background dark:bg-primary dark:text-primary-foreground hover:opacity-90 px-4 text-xs font-semibold shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
        >
          <Plus className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Tambah Tugas</span>
        </Button>
      </div>
    </div>
  );
}
