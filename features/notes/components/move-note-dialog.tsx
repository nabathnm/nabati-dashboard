"use client";

import { useState } from "react";
import { Home } from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useNoteActions } from "../hooks/use-notes";
import { getLastPosition, isSelfOrDescendant, type NoteTree } from "../tree";
import { UNTITLED_NOTE, type NoteSummary } from "../types";
import { NoteIcon } from "./note-icon";

interface MoveNoteDialogProps {
  note: NoteSummary;
  tree: NoteTree;
  onClose: () => void;
}

const OPTION_CLASS =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 disabled:hover:bg-transparent";

export function MoveNoteDialog({ note, tree, onClose }: MoveNoteDialogProps) {
  const { update } = useNoteActions();
  const [query, setQuery] = useState("");

  const term = query.trim().toLowerCase();
  const destinations = tree.notes.filter(
    item =>
      !isSelfOrDescendant(tree, item.id, note.id) &&
      (item.title || UNTITLED_NOTE).toLowerCase().includes(term)
  );

  const moveTo = (parentId: string | null) => {
    onClose();
    void update(note.id, {
      parent_id: parentId,
      position: getLastPosition(tree, parentId, note.id),
    });
  };

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[80dvh] max-w-md">
        <DialogHeader>
          <DialogTitle>Pindahkan halaman</DialogTitle>
          <DialogDescription>
            Pilih induk baru untuk &quot;{note.title || UNTITLED_NOTE}&quot;.
            Subhalamannya ikut pindah.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2">
          <Input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Cari halaman tujuan"
            aria-label="Cari halaman tujuan"
            className="h-11"
          />
          <ul>
            {!term && (
              <li>
                <button
                  type="button"
                  disabled={note.parent_id === null}
                  onClick={() => moveTo(null)}
                  className={OPTION_CLASS}
                >
                  <Home className="size-4 text-muted-foreground" aria-hidden="true" />
                  Tingkat teratas
                </button>
              </li>
            )}
            {destinations.map(item => (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={item.id === note.parent_id}
                  onClick={() => moveTo(item.id)}
                  className={OPTION_CLASS}
                >
                  <NoteIcon icon={item.icon} />
                  <span className="min-w-0">
                    <span className="block truncate">{item.title || UNTITLED_NOTE}</span>
                    {item.parent_id && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {tree
                          .ancestorsOf(item.id)
                          .map(parent => parent.title || UNTITLED_NOTE)
                          .join(" / ")}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {destinations.length === 0 && (
            <p className="px-2.5 py-3 text-sm text-muted-foreground">
              Tidak ada halaman tujuan yang cocok.
            </p>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
