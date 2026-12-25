"use client";

import { ExternalLink } from "lucide-react";
import type { Task } from "@/features/tasks/types";
import { useTaskSources } from "../hooks/use-task-sources";
import { buildSheetUrl } from "../sheet-url";

/** Asal tugas, misalnya "Jadwal Semester 5 · Basis Data". */
function useSourceLabel(task: Task) {
  const { data: sources } = useTaskSources();
  const source = sources?.find(item => item.id === task.source_id);
  return {
    source,
    label: [source?.name ?? "Google Sheets", task.source_data?.group]
      .filter(Boolean)
      .join(" · "),
  };
}

function MissingBadge() {
  return (
    <span className="shrink-0 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-200">
      Tidak ada lagi di sheet
    </span>
  );
}

function SourceLine({ task }: { task: Task }) {
  const { label } = useSourceLabel(task);
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <span className="max-w-full truncate" title={label}>
        {label}
      </span>
      {task.source_missing_at && <MissingBadge />}
    </span>
  );
}

export function TaskSourceLine({ task }: { task: Task }) {
  return task.source_id ? <SourceLine task={task} /> : null;
}

/** Penjelasan di form ubah tugas. */
export function TaskSourceNotice({ task }: { task: Task }) {
  const { source, label } = useSourceLabel(task);
  const { status, assignee, row } = task.source_data ?? {};
  const details = [
    status && `Status di sheet: ${status}`,
    assignee && `Penanggung jawab: ${assignee}`,
  ].filter(Boolean);

  return (
    <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3.5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium wrap-anywhere text-foreground">{label}</span>
        {task.source_missing_at && <MissingBadge />}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Judul, deskripsi, dan tenggat mengikuti Google Sheets. Ubah di sana, lalu
        sinkronkan.
        {details.length > 0 && ` ${details.join(". ")}.`}
      </p>
      {source && (
        <a
          href={buildSheetUrl(
            source.spreadsheet_id,
            source.sheet_id,
            task.source_missing_at ? undefined : row
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-foreground underline underline-offset-4 sm:min-h-0"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          Buka barisnya di Google Sheets
        </a>
      )}
    </div>
  );
}
