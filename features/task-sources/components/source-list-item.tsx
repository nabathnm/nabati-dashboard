"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale/id";
import {
  ExternalLink,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
  Undo2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useSourceActions } from "../hooks/use-task-sources";
import { buildSheetUrl } from "../sheet-url";
import type { TaskSource } from "../types";

const ITEM_CLASS = "min-h-11 sm:min-h-0";

function describe(source: TaskSource): string {
  const synced = source.last_synced_at
    ? `disinkronkan ${formatDistanceToNow(new Date(source.last_synced_at), {
        addSuffix: true,
        locale: localeId,
      })}`
    : "belum pernah disinkronkan";
  return [
    source.sheet_title,
    `${source.task_count} tugas`,
    source.is_active ? synced : "sinkron otomatis dijeda",
  ].join(" · ");
}

export function SourceListItem({
  source,
  canSync,
}: {
  source: TaskSource;
  canSync: boolean;
}) {
  const router = useRouter();
  const { sync, update, remove } = useSourceActions();
  const [dialog, setDialog] = useState<"remove" | "missing" | null>(null);
  const [deleteTasks, setDeleteTasks] = useState(false);
  const editPath = `/tasks/integrations/${source.id}`;
  const dismissedCount = source.dismissed_ids.length;

  const restoreDismissed = async () => {
    await update.mutateAsync({ id: source.id, dismissed_ids: [] });
    sync.mutate({ id: source.id });
  };

  return (
    <li className="p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold wrap-anywhere text-foreground">
            {source.name}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
            {describe(source)}
          </p>
        </div>
        <Button
          variant="outline"
          className="size-11 p-0 sm:h-9 sm:w-auto sm:px-4"
          disabled={!canSync || sync.isPending}
          onClick={() => sync.mutate({ id: source.id })}
          aria-label={`Sinkronkan ${source.name}`}
        >
          <RefreshCw
            className={cn(sync.isPending && "animate-spin")}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Sinkronkan</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Aksi untuk ${source.name}`}
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden sm:size-9"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem
              className={ITEM_CLASS}
              onClick={() => router.push(editPath)}
            >
              <Pencil />
              Ubah kolom dan pengaturan
            </DropdownMenuItem>
            <DropdownMenuItem
              className={ITEM_CLASS}
              onClick={() =>
                window.open(
                  buildSheetUrl(source.spreadsheet_id, source.sheet_id),
                  "_blank",
                  "noopener"
                )
              }
            >
              <ExternalLink />
              Buka di Google Sheets
            </DropdownMenuItem>
            <DropdownMenuItem
              className={ITEM_CLASS}
              onClick={() =>
                update.mutate({ id: source.id, is_active: !source.is_active })
              }
            >
              {source.is_active ? <Pause /> : <Play />}
              {source.is_active ? "Jeda sinkron otomatis" : "Lanjutkan sinkron otomatis"}
            </DropdownMenuItem>
            {dismissedCount > 0 && (
              <DropdownMenuItem
                className={ITEM_CLASS}
                disabled={!canSync}
                onClick={() => void restoreDismissed().catch(() => null)}
              >
                <Undo2 />
                Impor lagi {dismissedCount} tugas terhapus
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className={cn(ITEM_CLASS, "text-rose-700 dark:text-rose-300")}
              onClick={() => setDialog("remove")}
            >
              <Trash2 />
              Hapus sumber
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {source.status !== "ok" && source.last_error && (
        <div
          role="status"
          className="mt-3 flex flex-col gap-3 rounded-lg bg-amber-500/10 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-amber-900 dark:text-amber-200">
            {source.last_error}
          </p>
          {source.status === "needs_review" && (
            <Button
              variant="outline"
              className="h-11 sm:h-9"
              onClick={() => router.push(editPath)}
            >
              Pilih ulang kolom
            </Button>
          )}
          {source.status === "missing_rows" && (
            <Button
              variant="outline"
              className="h-11 sm:h-9"
              disabled={!canSync || sync.isPending}
              onClick={() => setDialog("missing")}
            >
              Lanjutkan sinkron
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={dialog === "missing"}
        title="Lanjutkan sinkron?"
        description="Tugas yang barisnya hilang tetap tersimpan di Nabatu dan ditandai tidak ada lagi di sheet."
        confirmLabel="Lanjutkan"
        isPending={sync.isPending}
        onConfirm={() =>
          sync.mutate(
            { id: source.id, confirmMissing: true },
            { onSettled: () => setDialog(null) }
          )
        }
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "remove"}
        title={`Hapus sumber ${source.name}?`}
        description={
          <>
            Spreadsheet Anda tidak berubah. Tugas yang sudah diimpor tetap ada sebagai
            tugas biasa, jadi bisa ikut dikirim ke Google Calendar saat Anda menekan
            Sinkron.
            <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-left text-foreground">
              <input
                type="checkbox"
                checked={deleteTasks}
                onChange={event => setDeleteTasks(event.target.checked)}
                className="size-4 shrink-0 accent-primary"
              />
              Hapus juga semua tugas dari sumber ini
            </label>
          </>
        }
        confirmLabel={deleteTasks ? "Hapus sumber dan tugasnya" : "Hapus sumber"}
        isPending={remove.isPending}
        error={remove.error?.message}
        onConfirm={() =>
          remove.mutate(
            { id: source.id, deleteTasks },
            { onSuccess: () => setDialog(null) }
          )
        }
        onClose={() => setDialog(null)}
      />
    </li>
  );
}
