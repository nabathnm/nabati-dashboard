"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FolderInput,
  MoreHorizontal,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useNoteActions } from "../hooks/use-notes";
import { getStepDestination, type NoteTree } from "../tree";
import { UNTITLED_NOTE, type NoteSummary } from "../types";
import { MoveNoteDialog } from "./move-note-dialog";

interface NoteActionsMenuProps {
  note: NoteSummary;
  tree: NoteTree;
  className?: string;
  onExportMarkdown?: () => void;
}

const ITEM_CLASS = "min-h-11 cursor-pointer gap-2 px-2 sm:min-h-8";

export function NoteActionsMenu({
  note,
  tree,
  className,
  onExportMarkdown,
}: NoteActionsMenuProps) {
  const actions = useNoteActions();
  const [isMoving, setIsMoving] = useState(false);
  const up = getStepDestination(tree, note.id, -1);
  const down = getStepDestination(tree, note.id, 1);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Aksi untuk ${note.title || UNTITLED_NOTE}`}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
            className
          )}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            className={ITEM_CLASS}
            onClick={() => actions.update(note.id, { is_favorite: !note.is_favorite })}
          >
            {note.is_favorite ? <StarOff /> : <Star />}
            {note.is_favorite ? "Hapus dari favorit" : "Tambah ke favorit"}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={ITEM_CLASS}
            onClick={() => actions.duplicate(note.id)}
          >
            <Copy />
            Duplikat halaman ini
          </DropdownMenuItem>
          {onExportMarkdown && (
            <DropdownMenuItem className={ITEM_CLASS} onClick={onExportMarkdown}>
              <Download />
              Unduh Markdown
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={ITEM_CLASS}
            disabled={!up}
            onClick={() => up && actions.update(note.id, up)}
          >
            <ArrowUp />
            Geser ke atas
          </DropdownMenuItem>
          <DropdownMenuItem
            className={ITEM_CLASS}
            disabled={!down}
            onClick={() => down && actions.update(note.id, down)}
          >
            <ArrowDown />
            Geser ke bawah
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM_CLASS} onClick={() => setIsMoving(true)}>
            <FolderInput />
            Pindahkan ke…
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={cn(ITEM_CLASS, "text-rose-700 dark:text-rose-300")}
            onClick={() => actions.trash(note)}
          >
            <Trash2 />
            Pindahkan ke sampah
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {isMoving && (
        <MoveNoteDialog note={note} tree={tree} onClose={() => setIsMoving(false)} />
      )}
    </>
  );
}
