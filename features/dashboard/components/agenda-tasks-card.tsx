"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Circle,
  Plus,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { CATEGORY_CONFIG } from "@/features/tasks/constants/category-config";
import { getErrorMessage, useTasks } from "@/features/tasks/hooks/use-task";
import { subscribeToTaskChanges } from "@/features/tasks/services/task-service";
import { cn } from "@/lib/utils";
import type { Task } from "@/features/tasks/types";

type TaskFilterTab = "all" | "urgent" | "overdue";

const ACTIVE_TASKS_FILTER = { is_completed: false } as const;

interface AgendaTasksCardProps {
  onOpenNewTask: () => void;
}

function formatDueDate(dateValue: string): string {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function AgendaTasksCard({ onOpenNewTask }: AgendaTasksCardProps) {
  const { tasks, isLoading, error, refresh, toggleComplete } =
    useTasks(ACTIVE_TASKS_FILTER);
  const [activeTab, setActiveTab] = useState<TaskFilterTab>("all");
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [referenceNow, setReferenceNow] = useState<number>(0);

  useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setReferenceNow(Date.now());
    }, 0);

    const unsubscribe = subscribeToTaskChanges(() => {
      setReferenceNow(Date.now());
      void refresh({ silent: true });
    });

    return () => {
      window.clearTimeout(syncTimer);
      unsubscribe();
    };
  }, [refresh]);

  const { overdueCount, urgentCount, filteredTasks } = useMemo(() => {
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    let overdueTotal = 0;
    let urgentTotal = 0;
    const matched: Task[] = [];

    for (const task of tasks) {
      if (!task.due_date || !referenceNow) {
        if (activeTab === "all") matched.push(task);
        continue;
      }
      const dueMs = new Date(task.due_date).getTime();
      if (Number.isNaN(dueMs)) {
        if (activeTab === "all") matched.push(task);
        continue;
      }

      const isOverdue = dueMs < referenceNow;
      const isUrgent = dueMs <= referenceNow + threeDaysMs;
      if (isOverdue) overdueTotal += 1;
      if (isUrgent) urgentTotal += 1;

      if (
        activeTab === "all" ||
        (activeTab === "overdue" && isOverdue) ||
        (activeTab === "urgent" && isUrgent)
      ) {
        matched.push(task);
      }
    }

    return {
      overdueCount: overdueTotal,
      urgentCount: urgentTotal,
      filteredTasks: matched.slice(0, 6),
    };
  }, [activeTab, referenceNow, tasks]);

  const handleCompleteTask = async (task: Task) => {
    try {
      setCompletingId(task.id);
      await toggleComplete(task.id, true);
      toast.success(`"${task.title}" ditandai selesai.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCompletingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/35 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Calendar className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">
              Agenda &amp; Tugas Aktif
            </h2>
            <p className="text-[11px] text-muted-foreground truncate">
              Prioritas tenggat terdekat yang perlu dikerjakan
            </p>
          </div>
        </div>

        <Link
          href="/tasks"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Semua Tugas</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 px-5 py-2.5">
        <div
          role="tablist"
          aria-label="Filter tugas aktif"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-muted/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "all"}
            onClick={() => setActiveTab("all")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === "all"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Semua Aktif ({tasks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "urgent"}
            onClick={() => setActiveTab("urgent")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === "urgent"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Tenggat Dekat ({urgentCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "overdue"}
            onClick={() => setActiveTab("overdue")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === "overdue"
                ? "bg-card text-rose-700 dark:text-[#BF616A] shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Terlambat ({overdueCount})
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-muted cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Tugas Baru</span>
        </button>
      </div>

      <div className="p-5">
        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-[#BF616A]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-8 px-4 text-center">
            <CheckCircle2
              className="size-7 text-emerald-600 dark:text-[#A3BE8C]"
              aria-hidden="true"
            />
            <p className="text-xs font-semibold text-foreground">
              {activeTab === "all"
                ? "Tidak ada tugas aktif"
                : activeTab === "urgent"
                  ? "Tidak ada tenggat dalam 3 hari ke depan"
                  : "Tidak ada tugas yang terlambat"}
            </p>
            <p className="text-[11px] text-muted-foreground max-w-xs">
              {activeTab === "all"
                ? "Tambahkan tugas baru agar jadwal kuliah, organisasi, dan kerja tetap terpantau."
                : "Beralih ke tab Semua Aktif atau tambahkan agenda baru."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70 bg-background/40">
            {filteredTasks.map(task => {
              const cat = CATEGORY_CONFIG[task.category] ?? CATEGORY_CONFIG.Lainnya;
              const dueMs = task.due_date ? new Date(task.due_date).getTime() : 0;
              const isOverdue =
                referenceNow > 0 && dueMs > 0 && !Number.isNaN(dueMs) && dueMs < referenceNow;
              const progress = Math.min(100, Math.max(0, task.progress));

              return (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs transition-colors hover:bg-muted/40"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <button
                      type="button"
                      disabled={completingId === task.id}
                      onClick={() => void handleCompleteTask(task)}
                      aria-label={`Tandai ${task.title} selesai`}
                      className="-m-2 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-emerald-600 dark:hover:text-[#A3BE8C] disabled:opacity-50 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Circle className="size-4" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <Link
                        href="/tasks"
                        className="block truncate font-semibold text-foreground hover:text-primary focus-visible:outline-hidden focus-visible:underline"
                      >
                        {task.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={cn("size-1.5 rounded-full", cat.dot)} />
                          <span>{cat.label}</span>
                        </span>
                        <span className="font-mono tabular-nums">{progress}%</span>
                      </div>
                    </div>
                  </div>

                  {task.due_date && (
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold",
                        isOverdue
                          ? "bg-rose-500/10 text-rose-700 dark:bg-[#BF616A]/15 dark:text-[#BF616A]"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <CalendarDays className="size-3" aria-hidden="true" />
                      <span>
                        {isOverdue ? "Terlambat" : formatDueDate(task.due_date)}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
