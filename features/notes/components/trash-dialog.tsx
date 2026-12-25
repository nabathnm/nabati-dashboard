"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatRelativeTime } from "@/lib/format";
import { useNoteActions } from "../hooks/use-notes";
import { isSelfOrDescendant, type NoteTree } from "../tree";
import { UNTITLED_NOTE, type NoteSummary } from "../types";
import { NoteIcon } from "./note-icon";

interface TrashDialogProps {
  open: boolean;
  tree: NoteTree;
  onOpenChange: (open: boolean) => void;
}

export function TrashDialog({ open, tree, onOpenChange }: TrashDialogProps) {
  const { restore, removeOrThrow } = useNoteActions();
  const router = useRouter();
  const openNoteId = usePathname().split("/")[2];
  const [target, setTarget] = useState<NoteSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeConfirm = () => {
    setTarget(null);
    setError(null);
  };

  const confirmDelete = async () => {
    if (!target) return;
    setIsDeleting(true);
    setError(null);
    try {
      if (openNoteId && isSelfOrDescendant(tree, openNoteId, target.id)) {
        router.push("/notes");
      }
      await removeOrThrow(target.id);
      closeConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus catatan.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[80dvh] max-w-md">
          <DialogHeader>
            <DialogTitle>Sampah</DialogTitle>
            <DialogDescription>
              Halaman di sini tetap tersimpan sampai Anda menghapusnya permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {tree.trashed.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Sampah kosong.</p>
            ) : (
              <ul className="divide-y divide-border">
                {tree.trashed.map(note => {
                  const title = note.title || UNTITLED_NOTE;
                  return (
                    <li key={note.id} className="flex items-center gap-2 py-1.5">
                      <NoteIcon icon={note.icon} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{title}</p>
                        <p className="text-xs text-muted-foreground">
                          Dibuang{" "}
                          {formatRelativeTime(note.trashed_at ?? "").toLowerCase()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 sm:size-9"
                        aria-label={`Pulihkan ${title}`}
                        onClick={() => restore(note.id)}
                      >
                        <RotateCcw aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-11 text-rose-700 sm:size-9 dark:text-rose-300"
                        aria-label={`Hapus permanen ${title}`}
                        onClick={() => setTarget(note)}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={target !== null}
        title="Hapus permanen?"
        description={`"${target?.title || UNTITLED_NOTE}" beserta semua subhalamannya akan dihapus dan tidak bisa dikembalikan.`}
        confirmLabel="Hapus permanen"
        isPending={isDeleting}
        error={error}
        onConfirm={confirmDelete}
        onClose={closeConfirm}
      />
    </>
  );
}
