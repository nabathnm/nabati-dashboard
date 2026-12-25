"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNoteActions } from "../hooks/use-notes";
import { getDropDestination, type DropZone, type NoteTree } from "../tree";
import { UNTITLED_NOTE, type NoteSummary } from "../types";
import { NoteActionsMenu } from "./note-actions-menu";
import { NoteIcon } from "./note-icon";

interface NoteTreeListProps {
  tree: NoteTree;
  activeId: string | undefined;
  expanded: ReadonlySet<string>;
  onToggle: (id: string, open: boolean) => void;
  onNavigate?: () => void;
}

const ROW_BUTTON_CLASS =
  "inline-flex h-11 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:size-7";

function getDropZone(event: DragEvent<HTMLElement>): DropZone {
  const { top, height } = event.currentTarget.getBoundingClientRect();
  const ratio = (event.clientY - top) / height;
  if (ratio < 0.25) return "before";
  return ratio > 0.75 ? "after" : "inside";
}

export function NoteTreeList({
  tree,
  activeId,
  expanded,
  onToggle,
  onNavigate,
}: NoteTreeListProps) {
  const { create, update } = useNoteActions();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; zone: DropZone } | null>(null);

  const endDrag = () => {
    setDraggingId(null);
    setDrop(null);
  };

  const handleDragOver = (event: DragEvent<HTMLElement>, id: string) => {
    if (!draggingId) return;
    const zone = getDropZone(event);
    if (!getDropDestination(tree, draggingId, id, zone)) {
      setDrop(null);
      return;
    }
    event.preventDefault();
    setDrop(prev => (prev?.id === id && prev.zone === zone ? prev : { id, zone }));
  };

  const handleDrop = (event: DragEvent<HTMLElement>, id: string) => {
    if (!draggingId) return;
    event.preventDefault();
    const zone = getDropZone(event);
    const destination = getDropDestination(tree, draggingId, id, zone);
    if (destination) {
      void update(draggingId, destination);
      if (zone === "inside") onToggle(id, true);
    }
    endDrag();
  };

  const renderLevel = (notes: NoteSummary[], depth: number) => (
    <ul>
      {notes.map(note => {
        const children = tree.childrenOf(note.id);
        const isOpen = expanded.has(note.id);
        const isActive = note.id === activeId;
        const title = note.title || UNTITLED_NOTE;
        const zone = drop?.id === note.id ? drop.zone : null;

        return (
          <li key={note.id}>
            <div
              draggable
              onDragStart={event => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", title);
                setDraggingId(note.id);
              }}
              onDragEnd={endDrag}
              onDragOver={event => handleDragOver(event, note.id)}
              onDragLeave={() => setDrop(null)}
              onDrop={event => handleDrop(event, note.id)}
              style={{ paddingLeft: Math.min(depth, 8) * 12 }}
              className={cn(
                "group/row relative flex items-center rounded-lg hover:bg-muted",
                isActive && "bg-muted font-semibold",
                draggingId === note.id && "opacity-50",
                zone === "inside" && "ring-2 ring-primary ring-inset",
                zone === "before" && "shadow-[inset_0_2px_0_var(--primary)]",
                zone === "after" && "shadow-[inset_0_-2px_0_var(--primary)]"
              )}
            >
              {children.length > 0 ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Tutup" : "Buka"} subhalaman ${title}`}
                  onClick={() => onToggle(note.id, !isOpen)}
                  className={ROW_BUTTON_CLASS}
                >
                  <ChevronRight
                    aria-hidden="true"
                    className={cn("size-3.5 transition-transform", isOpen && "rotate-90")}
                  />
                </button>
              ) : (
                <span className="w-9 shrink-0 md:w-7" />
              )}
              <Link
                href={`/notes/${note.id}`}
                draggable={false}
                aria-current={isActive ? "page" : undefined}
                onClick={onNavigate}
                className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:h-8"
              >
                <NoteIcon icon={note.icon} />
                <span className="truncate">{title}</span>
              </Link>
              <div className="flex shrink-0 md:pointer-events-none md:absolute md:right-0.5 md:rounded-md md:bg-muted md:opacity-0 md:group-hover/row:pointer-events-auto md:group-hover/row:opacity-100 md:has-focus-visible:pointer-events-auto md:has-focus-visible:opacity-100 md:has-aria-expanded:pointer-events-auto">
                <NoteActionsMenu note={note} tree={tree} className={ROW_BUTTON_CLASS} />
                <button
                  type="button"
                  aria-label={`Tambah subhalaman di ${title}`}
                  onClick={() => {
                    onToggle(note.id, true);
                    onNavigate?.();
                    void create(note.id);
                  }}
                  className={ROW_BUTTON_CLASS}
                >
                  <Plus className="size-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {isOpen && children.length > 0 && renderLevel(children, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return renderLevel(tree.childrenOf(null), 0);
}
