"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNoteActions, useNoteSearch, useNoteTree } from "../hooks/use-notes";
import { UNTITLED_NOTE, type NoteSummary } from "../types";
import { NoteIcon } from "./note-icon";
import { NoteTreeList } from "./note-tree-list";
import { TrashDialog } from "./trash-dialog";

interface NoteSidebarProps {
  activeId: string | undefined;
  expanded: ReadonlySet<string>;
  onToggle: (id: string, open: boolean) => void;
  onNavigate?: () => void;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <h2 className="px-2 pt-3 pb-1 text-xs font-semibold text-muted-foreground">
      {children}
    </h2>
  );
}

function NoteLink({
  note,
  snippet,
  onNavigate,
}: {
  note: NoteSummary;
  snippet?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={`/notes/${note.id}`}
      onClick={onNavigate}
      className="flex min-h-11 items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:min-h-8"
    >
      <NoteIcon icon={note.icon} />
      <span className="min-w-0">
        <span className="block truncate">{note.title || UNTITLED_NOTE}</span>
        {snippet && (
          <span className="line-clamp-2 text-xs text-muted-foreground">{snippet}</span>
        )}
      </span>
    </Link>
  );
}

export function NoteSidebar({
  activeId,
  expanded,
  onToggle,
  onNavigate,
}: NoteSidebarProps) {
  const { tree, isPending, isError, error, refetch } = useNoteTree();
  const { create } = useNoteActions();
  const [query, setQuery] = useState("");
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const search = useNoteSearch(query);
  const isSearchActive = query.trim().length >= 2;
  const favorites = tree.notes.filter(note => note.is_favorite);

  const renderBody = () => {
    if (isPending) {
      return (
        <div role="status" aria-label="Memuat daftar halaman" className="space-y-2 pt-3">
          <Skeleton className="h-7" />
          <Skeleton className="h-7" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      );
    }
    if (isError) {
      return (
        <div role="alert" className="space-y-2 px-2 pt-3 text-sm">
          <p>{error.message}</p>
          <Button variant="outline" onClick={() => refetch()} className="h-11 md:h-9">
            Coba lagi
          </Button>
        </div>
      );
    }
    if (isSearchActive) {
      return (
        <div aria-live="polite">
          <SectionLabel>Hasil pencarian</SectionLabel>
          {search.isError ? (
            <p className="px-2 text-sm">Pencarian gagal. Coba lagi sebentar lagi.</p>
          ) : search.results.length > 0 ? (
            search.results.map(({ note, snippet }) => (
              <NoteLink
                key={note.id}
                note={note}
                snippet={snippet}
                onNavigate={onNavigate}
              />
            ))
          ) : (
            <p className="px-2 text-sm text-muted-foreground">
              {search.isSearching
                ? "Mencari…"
                : `Tidak ada catatan yang memuat "${query.trim()}".`}
            </p>
          )}
        </div>
      );
    }
    return (
      <>
        {favorites.length > 0 && (
          <>
            <SectionLabel>Favorit</SectionLabel>
            {favorites.map(note => (
              <NoteLink key={note.id} note={note} onNavigate={onNavigate} />
            ))}
          </>
        )}
        <SectionLabel>Halaman</SectionLabel>
        {tree.notes.length === 0 ? (
          <p className="px-2 text-sm text-muted-foreground">Belum ada halaman.</p>
        ) : (
          <NoteTreeList
            tree={tree}
            activeId={activeId}
            expanded={expanded}
            onToggle={onToggle}
            onNavigate={onNavigate}
          />
        )}
      </>
    );
  };

  return (
    <nav aria-label="Halaman catatan" className="flex h-full min-h-0 flex-col gap-2">
      <Button
        onClick={() => {
          onNavigate?.();
          void create();
        }}
        className="h-11 shrink-0 bg-foreground text-background hover:bg-foreground/90 md:h-9 dark:bg-primary dark:text-primary-foreground"
      >
        <Plus aria-hidden="true" />
        Halaman baru
      </Button>
      <div className="relative shrink-0">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="text"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Cari judul atau isi"
          aria-label="Cari catatan"
          className="h-11 w-full rounded-lg border border-border bg-card pr-10 pl-8.5 text-base placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Hapus kata kunci"
            onClick={() => setQuery("")}
            className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{renderBody()}</div>
      <button
        type="button"
        onClick={() => setIsTrashOpen(true)}
        className="flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:h-9"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Sampah
        {tree.trashed.length > 0 && (
          <span className="ml-auto tabular-nums">{tree.trashed.length}</span>
        )}
      </button>
      <TrashDialog open={isTrashOpen} tree={tree} onOpenChange={setIsTrashOpen} />
    </nav>
  );
}
