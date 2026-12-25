"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, FileText, Plus, RefreshCw, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { NoteIcon } from "@/features/notes/components/note-icon";
import { useNoteTree } from "@/features/notes/hooks/use-notes";
import { UNTITLED_NOTE } from "@/features/notes/types";
import { formatDate } from "@/lib/format";

export function RecentNotesCard() {
  const { tree, isPending, isError, error, refetch } = useNoteTree();
  const notes = [...tree.notes]
    .sort(
      (a, b) =>
        Number(b.is_favorite) - Number(a.is_favorite) ||
        b.updated_at.localeCompare(a.updated_at)
    )
    .slice(0, 5);

  return (
    <aside className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileText
            className="size-4 shrink-0 text-sky-700 dark:text-[#88C0D0]"
            aria-hidden="true"
          />
          <h3 className="text-sm font-bold text-foreground truncate">Catatan Terbaru</h3>
        </div>
        <Link
          href="/notes"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1"
        >
          <span>Semua</span>
          <ArrowRight className="size-3" aria-hidden="true" />
        </Link>
      </div>

      <div className="p-3">
        {isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-[#BF616A]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error.message}</span>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
            >
              <RefreshCw className="size-3" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-6 px-3 text-center">
            <p className="text-xs font-semibold text-foreground">
              Belum ada catatan tersimpan
            </p>
            <p className="text-[11px] text-muted-foreground">
              Mulai menulis catatan kuliah, pekerjaan, atau ide project.
            </p>
            <Link
              href="/notes?new=1"
              className="mt-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Buat Catatan</span>
            </Link>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {notes.map(note => (
              <li key={note.id}>
                <Link
                  href={`/notes/${note.id}`}
                  className="flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl border border-transparent px-3 py-2 transition-colors hover:border-border/70 hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <NoteIcon icon={note.icon} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {note.title || UNTITLED_NOTE}
                      </p>
                      {note.parent_id && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {tree.byId.get(note.parent_id)?.title || UNTITLED_NOTE}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-muted-foreground">
                    {note.is_favorite && (
                      <Star
                        className="size-3 text-amber-600 dark:text-[#EBCB8B]"
                        aria-label="Favorit"
                      />
                    )}
                    <span>
                      {formatDate(note.updated_at, { day: "numeric", month: "short" })}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
