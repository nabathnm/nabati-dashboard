"use client";

import { addMonths, format, subMonths } from "date-fns";
import { AlertCircle, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import CalendarGrid from "@/features/tasks/components/calendar/calendar-grid";
import TaskTable from "@/features/tasks/components/task-table";
import { TaskToolbar, type TaskView } from "@/features/tasks/components/task-toolbar";
import TaskModal from "@/features/tasks/components/task-modal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useAutoSyncSources } from "@/features/task-sources/hooks/use-task-sources";
import { getErrorMessage, useTasks } from "@/features/tasks/hooks/use-task";
import {
  pullTasksFromGoogleCalendar,
  syncAllTasksToGoogleCalendar,
} from "@/features/tasks/services/task-service";
import type { Task, TaskCategory, TaskFilters } from "@/features/tasks/types";
import { Button } from "@base-ui/react";

function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export default function TaskViewSwitcher() {
  // Tampilan, filter, dan pencarian (dikendalikan toolbar)
  const [view, setView] = useState<TaskView>("calendar");
  const [filters, setFilters] = useState<TaskFilters>({});
  const [searchTerm, setSearchTerm] = useState("");

  // Bulan yang ditampilkan di kalender
  const [currentMonth, setCurrentMonth] = useState(() => new Date());

  // Modal tambah/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultDueDate, setDefaultDueDate] = useState<string | null>(null);

  // Konfirmasi hapus
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Error dari aksi
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSyncingGoogle, setIsSyncingGoogle] = useState(false);

  useAutoSyncSources();

  const debouncedSearch = useDebouncedValue(searchTerm.trim(), 300);

  // Gabungkan filter dan pencarian (sort_by ikut di dalam filters)
  const activeFilters = useMemo<TaskFilters>(
    () => ({
      ...filters,
      search: debouncedSearch || undefined,
    }),
    [filters, debouncedSearch]
  );

  const {
    tasks,
    isLoading,
    error,
    refresh,
    updateTask,
    toggleComplete,
    setPinned,
    deleteTask,
  } = useTasks(activeFilters);

  /* ---------- Navigasi bulan ---------- */

  const handlePrevMonth = useCallback(() => setCurrentMonth(m => subMonths(m, 1)), []);
  const handleNextMonth = useCallback(() => setCurrentMonth(m => addMonths(m, 1)), []);
  const handleToday = useCallback(() => setCurrentMonth(new Date()), []);

  /* ---------- Aksi ---------- */

  const runAction = useCallback(async (action: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  }, []);

  const handleTaskCompleteChange = useCallback(
    (taskId: string, isCompleted: boolean) =>
      runAction(() => toggleComplete(taskId, isCompleted)),
    [runAction, toggleComplete]
  );

  const handleToggleComplete = useCallback(
    (task: Task) => handleTaskCompleteChange(task.id, !task.is_completed),
    [handleTaskCompleteChange]
  );

  const handleTogglePin = useCallback(
    (task: Task) => runAction(() => setPinned(task.id, !task.is_pinned)),
    [runAction, setPinned]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!taskToDelete) return;
    setIsDeleting(true);
    await runAction(async () => {
      const { calendarWarning } = await deleteTask(taskToDelete.id);
      if (calendarWarning) toast.warning(calendarWarning, { duration: 10000 });
    });
    setIsDeleting(false);
    setTaskToDelete(null);
  }, [taskToDelete, runAction, deleteTask]);

  const handleTaskDateChange = useCallback(
    (taskId: string, newDate: string) =>
      runAction(() => updateTask(taskId, { due_date: newDate })),
    [runAction, updateTask]
  );

  const handleTaskDescriptionChange = useCallback(
    (taskId: string, newDescription: string) =>
      runAction(() => updateTask(taskId, { description: newDescription })),
    [runAction, updateTask]
  );

  const handleTaskTitleChange = useCallback(
    (taskId: string, newTitle: string) =>
      runAction(() => updateTask(taskId, { title: newTitle })),
    [runAction, updateTask]
  );

  const handleTaskCategoryChange = useCallback(
    (taskId: string, newCategory: TaskCategory) =>
      runAction(() => updateTask(taskId, { category: newCategory })),
    [runAction, updateTask]
  );

  const handleTaskProgressChange = useCallback(
    (taskId: string, newProgress: number) =>
      runAction(() => updateTask(taskId, { progress: newProgress })),
    [runAction, updateTask]
  );

  /* ---------- Modal ---------- */

  const handleCreateTask = useCallback(() => {
    setEditingTask(null);
    setDefaultDueDate(null);
    setModalOpen(true);
  }, []);

  const handleDateClick = useCallback((date: Date) => {
    setEditingTask(null);
    setDefaultDueDate(format(date, "yyyy-MM-dd"));
    setModalOpen(true);
  }, []);

  const handleEditTask = useCallback((task: Task) => {
    setEditingTask(task);
    setDefaultDueDate(null);
    setModalOpen(true);
  }, []);

  const handleModalClose = useCallback((open: boolean) => {
    setModalOpen(open);
    if (!open) {
      setEditingTask(null);
      setDefaultDueDate(null);
    }
  }, []);

  const handleModalSuccess = useCallback(() => refresh({ silent: true }), [refresh]);

  const handleSyncGoogleCalendar = useCallback(async () => {
    setIsSyncingGoogle(true);
    try {
      const summary = await pullTasksFromGoogleCalendar({ referenceDate: currentMonth });
      const pushSummary = await syncAllTasksToGoogleCalendar({ onlyUnlinked: true });
      await refresh();

      const allErrors = [...(summary.errors || []), ...(pushSummary.errors || [])];
      if (allErrors.length > 0) {
        toast.error(`Peringatan sinkronisasi: ${allErrors.join(", ")}`);
      }

      if (
        summary.imported > 0 ||
        summary.updated > 0 ||
        summary.deleted > 0 ||
        pushSummary.synced > 0
      ) {
        const parts: string[] = [];
        if (summary.imported > 0) parts.push(`${summary.imported} event baru diimpor`);
        if (summary.updated > 0) parts.push(`${summary.updated} diperbarui`);
        if (summary.deleted > 0) parts.push(`${summary.deleted} dihapus`);
        if (pushSummary.synced > 0) {
          parts.push(`${pushSummary.synced} tugas dikirim ke Google Calendar`);
        }

        const currentMonthKey = format(currentMonth, "yyyy-MM");
        const otherMonthTasks = (summary.importedTasks || []).filter(t => {
          if (!t.due_date) return false;
          return !t.due_date.startsWith(currentMonthKey);
        });

        if (otherMonthTasks.length > 0 && view === "calendar") {
          const firstTask = otherMonthTasks[0];
          const taskDate = new Date(firstTask.due_date!);
          const targetMonthName = format(taskDate, "MMMM yyyy");

          toast.success(
            `Sinkronisasi selesai! ${parts.join(", ")}. Ada event pada ${targetMonthName}.`,
            {
              action: {
                label: `Lihat ${format(taskDate, "MMM yyyy")}`,
                onClick: () => setCurrentMonth(taskDate),
              },
              duration: 8000,
            }
          );
        } else {
          toast.success(`Sinkronisasi selesai! ${parts.join(", ")}.`);
        }
      } else {
        toast.info(
          summary.totalGoogleEvents > 0
            ? `Sinkronisasi selesai. Semua ${summary.totalGoogleEvents} event di Google Calendar sudah cocok dengan tugas Anda.`
            : `Sinkronisasi selesai. Tidak ada event ditemukan di Google Calendar untuk rentang 3 bulan. Pastikan event dibuat sebagai "Acara" (Event) di Google Calendar.`
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsSyncingGoogle(false);
    }
  }, [refresh, currentMonth, view]);

  const errorMessage = error ?? actionError;

  return (
    <div className="space-y-5">
      <TaskToolbar
        view={view}
        onViewChange={setView}
        filters={filters}
        onFiltersChange={setFilters}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        currentMonth={currentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onToday={handleToday}
        onCreateTask={handleCreateTask}
        onSyncGoogle={handleSyncGoogleCalendar}
        isSyncingGoogle={isSyncingGoogle}
      />

      {/* Minimalist Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </div>
          {actionError && (
            <Button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Tutup pesan kesalahan"
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-destructive/70 hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      )}

      {/* Main View Container dengan transisi halus */}
      <div key={view} className="animate-in fade-in-0 duration-200">
        {view === "list" && (
          <TaskTable
            tasks={tasks}
            isLoading={isLoading}
            onToggleComplete={handleToggleComplete}
            onTogglePin={handleTogglePin}
            onDeleteTask={setTaskToDelete}
            onEditTask={handleEditTask}
            onCreateTask={handleCreateTask}
          />
        )}

        {view === "calendar" && (
          <CalendarGrid
            currentMonth={currentMonth}
            tasks={tasks}
            onDateClick={handleDateClick}
            onTaskDateChange={handleTaskDateChange}
            onTaskCompleteChange={handleTaskCompleteChange}
            onTaskDescriptionChange={handleTaskDescriptionChange}
            onTaskTitleChange={handleTaskTitleChange}
            onTaskCategoryChange={handleTaskCategoryChange}
            onTaskProgressChange={handleTaskProgressChange}
            onEditTask={handleEditTask}
            onDeleteTask={setTaskToDelete}
            onTogglePin={handleTogglePin}
          />
        )}
      </div>

      <TaskModal
        open={modalOpen}
        onOpenChange={handleModalClose}
        task={editingTask}
        defaultDueDate={defaultDueDate}
        onSuccess={handleModalSuccess}
      />

      {/* Minimalist Delete Confirmation Dialog */}
      <AlertDialog
        open={!!taskToDelete}
        onOpenChange={open => {
          if (!open && !isDeleting) setTaskToDelete(null);
        }}
      >
        <AlertDialogContent className="max-w-sm rounded-3xl border border-border/60 bg-card/95 p-6 backdrop-blur-md shadow-xl">
          <AlertDialogHeader className="space-y-3 text-left">
            <div className="flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-4.5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <AlertDialogTitle className="text-base font-semibold tracking-tight text-foreground">
                Hapus tugas ini?
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground">
                Tugas{" "}
                <span className="font-medium text-foreground">
                  &ldquo;{taskToDelete?.title}&rdquo;
                </span>{" "}
                {taskToDelete?.source_id
                  ? "dihapus dari Nabatu dan tidak diimpor lagi. Barisnya di Google Sheets tidak berubah."
                  : "akan dihapus secara permanen dan tidak dapat dikembalikan."}
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>

          <AlertDialogFooter className="mt-5 flex-row justify-end gap-2">
            <AlertDialogCancel
              disabled={isDeleting}
              className="mt-0 h-9 rounded-full border-border/70 px-4 text-xs font-medium cursor-pointer"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={e => {
                e.preventDefault();
                void handleConfirmDelete();
              }}
              className="h-9 rounded-full bg-destructive px-4 text-xs font-medium text-destructive-foreground hover:bg-destructive/90 border-0 cursor-pointer"
            >
              {isDeleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
