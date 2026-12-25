import type { NoteBlock } from "./editor-schema";

/** Data halaman untuk sidebar dan daftar, tanpa isi. */
export interface NoteSummary {
  id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  position: number;
  is_favorite: boolean;
  trashed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoteDetail {
  id: string;
  title: string;
  content: NoteBlock[];
  version: number;
}

export interface NoteSearchHit {
  id: string;
  plain_text: string;
}

export type NoteDraft = Partial<Pick<NoteDetail, "title" | "content">>;

export type NoteMetaPatch = Partial<
  Pick<NoteSummary, "parent_id" | "icon" | "position" | "is_favorite" | "trashed_at">
>;

export const UNTITLED_NOTE = "Tanpa judul";
