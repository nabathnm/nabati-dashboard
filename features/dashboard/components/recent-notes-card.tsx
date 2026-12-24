"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Pin,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getNotes, subscribeToNoteChanges } from "@/features/notes/services/note-service";
import type { Note } from "@/features/notes/types";

function formatRelativeDate(dateValue: string): string {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

export function RecentNotesCard() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotes = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const list = await getNotes({ is_archived: false });
      const sorted = [...list].sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });
      setNotes(sorted.slice(0, 5));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat catatan.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getNotes({ is_archived: false })
      .then(list => {
        if (!active) return;
        const sorted = [...list].sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        });
        setNotes(sorted.slice(0, 5));
        setError(null);
      })
      .catch(err => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat catatan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeToNoteChanges(() => {
      void loadNotes(true);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadNotes]);

  return (
    <aside className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <FileText
            className="size-4 shrink-0 text-sky-700 dark:text-[#88C0D0]"
            aria-hidden="true"
          />
          <h3 className="text-sm font-bold text-foreground truncate">
            Catatan Terbaru
          </h3>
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
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-[#BF616A]"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadNotes(false)}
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
              Mulai menulis dokumen kuliah, pekerjaan, atau ide project.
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
                  href={`/notes?noteId=${encodeURIComponent(note.id)}`}
                  className="flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl border border-transparent px-3 py-2 transition-colors hover:border-border/70 hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="text-base leading-none shrink-0" aria-hidden="true">
                      {note.icon || "📄"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {note.title || "Dokumen Tanpa Judul"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {note.category}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-muted-foreground">
                    {note.is_pinned && (
                      <Pin
                        className="size-3 text-amber-600 dark:text-[#EBCB8B]"
                        aria-label="Disematkan"
                      />
                    )}
                    <span>{formatRelativeDate(note.updated_at)}</span>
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
