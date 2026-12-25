import type { NoteSummary } from "./types";

const POSITION_GAP = 1024;

export type DropZone = "before" | "inside" | "after";

export interface NoteTree {
  /** Halaman di luar sampah. */
  notes: NoteSummary[];
  trashed: NoteSummary[];
  byId: Map<string, NoteSummary>;
  isVisible: (id: string) => boolean;
  childrenOf: (parentId: string | null) => NoteSummary[];
  /** Dari halaman teratas sampai induk langsung. */
  ancestorsOf: (id: string) => NoteSummary[];
}

export function buildNoteTree(all: NoteSummary[]): NoteTree {
  const byId = new Map(all.map(note => [note.id, note]));

  const ancestorsOf = (id: string) => {
    const path: NoteSummary[] = [];
    const seen = new Set([id]);
    let parentId = byId.get(id)?.parent_id ?? null;
    while (parentId && !seen.has(parentId)) {
      seen.add(parentId);
      const parent = byId.get(parentId);
      if (!parent) break;
      path.unshift(parent);
      parentId = parent.parent_id;
    }
    return path;
  };

  const isVisible = (id: string) => {
    const note = byId.get(id);
    return Boolean(
      note && !note.trashed_at && ancestorsOf(id).every(parent => !parent.trashed_at)
    );
  };

  const notes = all.filter(note => isVisible(note.id));
  const children = new Map<string | null, NoteSummary[]>();
  for (const note of notes) {
    const key = note.parent_id && byId.has(note.parent_id) ? note.parent_id : null;
    children.set(key, [...(children.get(key) ?? []), note]);
  }
  for (const list of children.values()) {
    list.sort(
      (a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at)
    );
  }

  return {
    notes,
    trashed: all
      .filter(note => note.trashed_at)
      .sort((a, b) => (b.trashed_at ?? "").localeCompare(a.trashed_at ?? "")),
    byId,
    isVisible,
    childrenOf: parentId => children.get(parentId) ?? [],
    ancestorsOf,
  };
}

export function isSelfOrDescendant(tree: NoteTree, id: string, maybeAncestorId: string) {
  return (
    id === maybeAncestorId ||
    tree.ancestorsOf(id).some(parent => parent.id === maybeAncestorId)
  );
}

function positionAt(siblings: NoteSummary[], index: number): number {
  const previous = siblings[index - 1];
  const next = siblings[index];
  if (previous && next) return (previous.position + next.position) / 2;
  if (previous) return previous.position + POSITION_GAP;
  if (next) return next.position - POSITION_GAP;
  return POSITION_GAP;
}

export function getLastPosition(
  tree: NoteTree,
  parentId: string | null,
  movingId?: string
): number {
  const siblings = tree.childrenOf(parentId).filter(note => note.id !== movingId);
  return positionAt(siblings, siblings.length);
}

/** Tujuan pindah untuk seret-lepas, atau null jika tidak sah. */
export function getDropDestination(
  tree: NoteTree,
  movingId: string,
  targetId: string,
  zone: DropZone
): { parent_id: string | null; position: number } | null {
  const target = tree.byId.get(targetId);
  if (!target || isSelfOrDescendant(tree, targetId, movingId)) return null;

  if (zone === "inside") {
    return { parent_id: targetId, position: getLastPosition(tree, targetId, movingId) };
  }
  const siblings = tree.childrenOf(target.parent_id).filter(note => note.id !== movingId);
  const targetIndex = siblings.findIndex(note => note.id === targetId);
  return {
    parent_id: target.parent_id,
    position: positionAt(siblings, zone === "before" ? targetIndex : targetIndex + 1),
  };
}

/** Geser satu langkah di antara saudaranya, atau null jika sudah di ujung. */
export function getStepDestination(tree: NoteTree, id: string, step: -1 | 1) {
  const note = tree.byId.get(id);
  if (!note) return null;
  const siblings = tree.childrenOf(note.parent_id);
  const neighbor = siblings[siblings.findIndex(item => item.id === id) + step];
  return neighbor
    ? getDropDestination(tree, id, neighbor.id, step < 0 ? "before" : "after")
    : null;
}
