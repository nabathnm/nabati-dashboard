"use client";

import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale/id";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useSchedule, useScheduleActions } from "../hooks/use-task-sources";
import { getConnectUrl } from "../sheet-url";
import type { SheetsSchedule } from "../types";

function describe(schedule: SheetsSchedule): string {
  if (!schedule.available) {
    return "Belum bisa dipakai. Isi SUPABASE_SECRET_KEY, CRON_SECRET, dan TOKEN_ENCRYPTION_KEY di server.";
  }
  if (!schedule.enabled) {
    return "Tugas diperbarui setiap pagi walau Nabatu tidak dibuka. Izin baca Google Anda disimpan terenkripsi di server.";
  }
  if (schedule.status === "expired") {
    return "Berhenti karena izin Google sudah habis. Hubungkan lagi untuk melanjutkan.";
  }
  return schedule.last_run_at
    ? `Terakhir berjalan ${formatDistanceToNow(new Date(schedule.last_run_at), {
        addSuffix: true,
        locale: localeId,
      })}.`
    : "Berjalan setiap pagi antara pukul 05.00 dan 06.00 WIB.";
}

export function DailySync({ isConnected }: { isConnected: boolean }) {
  const { data: schedule, error, isPending, refetch } = useSchedule();
  const { enable, disable } = useScheduleActions();
  const isBusy = enable.isPending || disable.isPending;

  if (isPending) return <Skeleton className="h-20 w-full rounded-xl" />;

  const isExpired = schedule?.enabled && schedule.status === "expired";
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
      <div className="min-w-0 flex-1">
        <h2 id="daily-sync-title" className="text-sm font-semibold text-foreground">
          Sinkron harian
        </h2>
        <p
          id="daily-sync-note"
          role={error || isExpired ? "alert" : undefined}
          className={cn(
            "mt-0.5 text-sm wrap-anywhere text-muted-foreground",
            (error || isExpired) && "text-amber-900 dark:text-amber-200"
          )}
        >
          {error ? error.message : describe(schedule)}
        </p>
      </div>
      {error ? (
        <Button variant="outline" className="h-11 sm:h-9" onClick={() => refetch()}>
          Coba lagi
        </Button>
      ) : isExpired ? (
        // Saat belum terhubung, tombol di panel atas sudah cukup.
        isConnected && (
          <a
            href={getConnectUrl("/tasks/integrations")}
            className={cn(buttonVariants(), "h-11 w-full sm:h-9 sm:w-auto")}
          >
            Hubungkan lagi
          </a>
        )
      ) : (
        schedule.available && (
          <Switch
            aria-labelledby="daily-sync-title"
            aria-describedby="daily-sync-note"
            className="after:-inset-x-4 after:-inset-y-3.5"
            checked={schedule.enabled}
            disabled={isBusy || (!schedule.enabled && !isConnected)}
            onCheckedChange={checked => (checked ? enable : disable).mutate()}
          />
        )
      )}
    </section>
  );
}
