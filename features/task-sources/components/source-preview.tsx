"use client";

import { format } from "date-fns";
import { id as localeId } from "date-fns/locale/id";
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { PreviewResult, SourceData } from "../types";

const MAX_EXAMPLES = 3;

function formatDue(iso: string): string {
  const date = new Date(iso);
  const isEndOfDay = format(date, "HH:mm") === "23:59";
  return format(date, isEndOfDay ? "d MMM yyyy" : "d MMM yyyy, HH:mm", {
    locale: localeId,
  });
}

function getProblems(preview: PreviewResult): string[] {
  const problems: string[] = [];
  if (preview.invalidDates.length > 0) {
    const examples = preview.invalidDates
      .slice(0, MAX_EXAMPLES)
      .map(({ row, value }) => `"${value}" di baris ${row}`)
      .join(", ");
    problems.push(`Tanggal tidak terbaca: ${examples}. Tugasnya masuk tanpa tenggat.`);
  }
  if (preview.guessedYears > 0) {
    problems.push(
      `${preview.guessedYears} tanggal tidak menyebut tahun, jadi dipakai tahun yang terdekat.`
    );
  }
  if (preview.duplicates > 0) {
    problems.push(
      `${preview.duplicates} baris punya judul dan grup yang sama dengan baris lain. Pilih kolom ID unik jika ada, supaya tidak tertukar.`
    );
  }
  if (preview.skippedWithoutTitle > 0) {
    problems.push(`${preview.skippedWithoutTitle} baris tanpa judul dilewati.`);
  }
  if (preview.skippedOtherAssignee > 0) {
    problems.push(
      `${preview.skippedOtherAssignee} baris dengan penanggung jawab lain dilewati.`
    );
  }
  return problems;
}

function PreviewTask({ task }: { task: SourceData }) {
  const details = [
    task.group,
    task.due ? formatDue(task.due) : "Tanpa tenggat",
    task.progress === null ? null : `${task.progress}%`,
    task.assignee,
  ].filter(Boolean);

  return (
    <li className="px-4 py-3">
      <p className="text-sm font-medium wrap-anywhere text-foreground">{task.title}</p>
      <p className="mt-0.5 text-xs wrap-anywhere text-muted-foreground">
        {details.join(" · ")}
      </p>
    </li>
  );
}

interface SourcePreviewProps {
  preview: PreviewResult | undefined;
  error: Error | null;
  isReady: boolean;
  isUpdating: boolean;
}

export function SourcePreview({
  preview,
  error,
  isReady,
  isUpdating,
}: SourcePreviewProps) {
  return (
    <section aria-label="Pratinjau" className="rounded-xl border border-border bg-card">
      <header className="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">
          {preview && isReady && !error
            ? `${preview.total} tugas akan diimpor`
            : "Pratinjau"}
        </h2>
        {isReady && isUpdating && (
          <Loader2
            className="size-4 animate-spin text-muted-foreground"
            aria-label="Memperbarui pratinjau"
          />
        )}
      </header>

      {!isReady ? (
        <p className="p-4 text-sm text-muted-foreground">
          Pilih kolom judul untuk melihat tugas yang akan masuk.
        </p>
      ) : error ? (
        <p role="alert" className="p-4 text-sm text-rose-700 dark:text-rose-300">
          {error.message}
        </p>
      ) : !preview ? (
        <div className="space-y-3 p-4">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : (
        <>
          {getProblems(preview).length > 0 && (
            <ul className="space-y-1.5 border-b border-border bg-muted/40 px-4 py-3 text-xs leading-relaxed text-foreground">
              {getProblems(preview).map(problem => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
          {preview.tasks.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              Tidak ada baris yang bisa menjadi tugas dengan pilihan ini.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {preview.tasks.map(task => (
                <PreviewTask key={task.row} task={task} />
              ))}
            </ul>
          )}
          {preview.total > preview.tasks.length && (
            <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
              dan {preview.total - preview.tasks.length} tugas lagi
            </p>
          )}
        </>
      )}
    </section>
  );
}
