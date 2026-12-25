"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime } from "@/lib/format";
import { useNoteActions, useNoteTree } from "../hooks/use-notes";
import { UNTITLED_NOTE } from "../types";
import { NoteIcon } from "./note-icon";

const RECENT_LIMIT = 12;

/** Menangani /notes?new=1 dari navbar, pencarian, dan beranda. */
function CreateNoteRedirect() {
  const router = useRouter();
  const { createOrThrow } = useNoteActions();
  const hasStarted = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(() => {
    createOrThrow().then(
      note => router.replace(`/notes/${note.id}`),
      (err: unknown) =>
        setError(err instanceof Error ? err.message : "Gagal membuat catatan.")
    );
  }, [createOrThrow, router]);

  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    start();
  }, [start]);

  return error ? (
    <div
      role="alert"
      className="space-y-3 rounded-xl border border-border bg-card p-5 text-sm"
    >
      <p>{error}</p>
      <Button
        variant="outline"
        className="h-11 sm:h-9"
        onClick={() => {
          setError(null);
          start();
        }}
      >
        Coba lagi
      </Button>
    </div>
  ) : (
    <p
      role="status"
      className="flex items-center gap-2 py-6 text-sm text-muted-foreground"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      Membuat halaman baru…
    </p>
  );
}

export function NotesHome() {
  const isCreating = useSearchParams().get("new") === "1";
  const { tree, isPending, isError, error, refetch } = useNoteTree();
  const { create } = useNoteActions();

  if (isCreating) return <CreateNoteRedirect />;

  const recent = [...tree.notes]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, RECENT_LIMIT);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold tracking-tight">Catatan</h1>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">
        Halaman yang terakhir Anda ubah.
      </p>
      {isPending ? (
        <div role="status" aria-label="Memuat catatan" className="space-y-2">
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-12 rounded-xl" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm"
        >
          <p>{error.message} Periksa koneksi internet Anda.</p>
          <Button variant="outline" onClick={() => refetch()} className="h-11 sm:h-9">
            Coba lagi
          </Button>
        </div>
      ) : recent.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed border-border bg-card/50 p-5 text-sm">
          <p className="text-muted-foreground">
            Belum ada catatan. Buat halaman pertama, lalu tambahkan subhalaman di
            dalamnya.
          </p>
          <Button
            variant="outline"
            onClick={() => create()}
            className="h-11 bg-card sm:h-9"
          >
            <Plus aria-hidden="true" />
            Buat halaman pertama
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {recent.map(note => {
            const parents = tree.ancestorsOf(note.id);
            return (
              <li key={note.id}>
                <Link
                  href={`/notes/${note.id}`}
                  className="flex min-h-13 items-center gap-3 px-4 py-2 hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <NoteIcon icon={note.icon} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {note.title || UNTITLED_NOTE}
                    </span>
                    {parents.length > 0 && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {parents.map(parent => parent.title || UNTITLED_NOTE).join(" / ")}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelativeTime(note.updated_at)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
