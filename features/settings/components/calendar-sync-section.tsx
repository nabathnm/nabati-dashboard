"use client";

import { useState } from "react";
import { ArrowDownToLine, Calendar, Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TASK_CATEGORIES } from "@/features/tasks/services/task-service";
import type { TaskCategory } from "@/features/tasks/types";
import { cn } from "@/lib/utils";
import type { GoogleIntegration } from "../hooks/use-google-integration";

export function CalendarSyncSection({ google }: { google: GoogleIntegration }) {
  // null berarti belum diubah pengguna, sehingga nilai dari server yang dipakai.
  const [autoSyncTask, setAutoSyncTask] = useState<boolean | null>(null);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<Set<TaskCategory>>(
    () => new Set(TASK_CATEGORIES)
  );

  function toggleCategory(cat: TaskCategory) {
    setSelectedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) {
        next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/50">
            <Calendar className="size-4 text-foreground" />
          </div>
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Sinkronisasi Tugas & Kalender
            </h2>
            <p className="text-xs text-muted-foreground">
              Atur penyelarasan dua arah antara daftar tugas dan Google Calendar.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void google.pullEvents()}
            disabled={google.syncingCalendar}
            className="cursor-pointer"
          >
            <ArrowDownToLine className="size-3.5" />
            <span>Tarik</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void google.pushTasks()}
            disabled={google.syncingCalendar}
            className="cursor-pointer"
          >
            <RefreshCw
              className={cn("size-3.5", google.syncingCalendar && "animate-spin")}
            />
            <span>{google.syncingCalendar ? "Menyinkronkan..." : "Kirim ke Google"}</span>
          </Button>
        </div>
      </div>

      <div className="divide-y divide-border/50 border-t border-border/50">
        {/* Row 1: Auto Sync */}
        <div className="flex items-center justify-between gap-6 px-5 py-4 sm:px-6">
          <div className="space-y-0.5">
            <label
              htmlFor="auto-sync"
              className="text-sm font-medium text-foreground cursor-pointer"
            >
              Sinkronisasi otomatis
            </label>
            <p className="text-xs text-muted-foreground">
              Tambahkan tugas baru yang memiliki tenggat waktu langsung ke kalender utama.
            </p>
          </div>
          <Switch
            id="auto-sync"
            checked={autoSyncTask ?? google.status.calendarSyncEnabled}
            onCheckedChange={setAutoSyncTask}
          />
        </div>

        {/* Row 2: Reminder */}
        <div className="flex items-center justify-between gap-6 px-5 py-4 sm:px-6">
          <div className="space-y-0.5">
            <label
              htmlFor="reminder"
              className="text-sm font-medium text-foreground cursor-pointer"
            >
              Pengingat batas waktu
            </label>
            <p className="text-xs text-muted-foreground">
              Aktifkan notifikasi kalender 1 hari sebelum tenggat tugas berakhir.
            </p>
          </div>
          <Switch
            id="reminder"
            checked={reminderEnabled}
            onCheckedChange={setReminderEnabled}
          />
        </div>

        {/* Row 3: Filter Kategori */}
        <div className="space-y-3 px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-foreground">
              Kategori yang disinkronkan
            </span>
            <span className="text-[11px] text-muted-foreground">
              {selectedCategories.size}/{TASK_CATEGORIES.length} aktif
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {TASK_CATEGORIES.map(cat => {
              const isSelected = selectedCategories.has(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 cursor-pointer",
                    isSelected
                      ? "border-foreground bg-foreground text-background dark:border-primary dark:bg-primary dark:text-primary-foreground"
                      : "border-border/70 bg-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  )}
                >
                  {isSelected && <Check className="size-3" />}
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
