import { supabase } from "@/lib/supabase";
import { blocksToPlainText } from "../plain-text";
import type {
  NoteDetail,
  NoteDraft,
  NoteMetaPatch,
  NoteSearchHit,
  NoteSummary,
} from "../types";
import { getImagePaths, listNoteImages, removeNoteImages } from "./note-image-service";

const TABLE = "notes";
const SUMMARY_COLUMNS =
  "id, parent_id, title, icon, position, is_favorite, trashed_at, created_at, updated_at";
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Catatan sudah diubah atau dihapus dari tempat lain. */
export class NoteConflictError extends Error {
  constructor() {
    super("Catatan ini sudah diubah di tab atau perangkat lain.");
    this.name = "NoteConflictError";
  }
}

/** Kolom turunan yang harus selalu ikut disimpan bersama content. */
function withDerivedColumns<T extends { content?: NoteDetail["content"] }>(input: T) {
  if (!input.content) return input;
  return {
    ...input,
    plain_text: blocksToPlainText(input.content),
    image_paths: getImagePaths(input.content),
  };
}

function fail(action: string, error: { message: string }): never {
  console.error(`[notes] ${action}:`, error.message);
  throw new Error(`Gagal ${action}.`);
}

export async function listNotes(): Promise<NoteSummary[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select(SUMMARY_COLUMNS)
    .order("position");
  if (error) fail("memuat daftar catatan", error);
  return data;
}

export async function getNote(id: string): Promise<NoteDetail | null> {
  if (!UUID_PATTERN.test(id)) return null;
  // Tunggu simpanan terakhir agar isi dan versinya tidak tertinggal.
  await pendingSaves.get(id);
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, title, content, version")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("memuat catatan", error);
  return data;
}

export async function createNote(input: {
  parent_id: string | null;
  position: number;
  title?: string;
  icon?: string | null;
  content?: NoteDetail["content"];
}): Promise<NoteSummary> {
  const { data, error } = await supabase
    .from(TABLE)
    .insert(withDerivedColumns(input))
    .select(SUMMARY_COLUMNS)
    .single();
  if (error) fail("membuat catatan", error);
  return data;
}

export async function updateNoteMeta(id: string, patch: NoteMetaPatch): Promise<void> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(patch)
    .eq("id", id)
    .select("id");
  if (error) fail("memperbarui catatan", error);
  if (data.length === 0) throw new Error("Catatan tidak ditemukan.");
}

/** Hanya menyimpan jika versi di server masih sama dengan yang dibuka. */
export async function saveNoteDraft(
  id: string,
  version: number,
  draft: NoteDraft
): Promise<{ version: number; updated_at: string }> {
  const { data, error } = await supabase
    .from(TABLE)
    .update(withDerivedColumns(draft))
    .eq("id", id)
    .eq("version", version)
    .select("version, updated_at")
    .maybeSingle();
  if (error) fail("menyimpan catatan", error);
  if (!data) throw new NoteConflictError();
  return data;
}

/** Menghapus catatan beserta subhalamannya. subtreeIds harus memuat id itu sendiri. */
export async function deleteNote(id: string, subtreeIds: string[]): Promise<void> {
  // Kumpulkan sebelum dihapus, karena setelahnya daftar gambarnya ikut hilang.
  const images = await collectImages(subtreeIds).catch((error: unknown) => {
    console.warn("[notes] Daftar gambar gagal dibaca, berkas tidak dibersihkan:", error);
    return [];
  });

  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) fail("menghapus catatan", error);

  try {
    // Duplikat bisa memakai berkas yang sama, jadi sisakan yang masih dirujuk.
    const inUse = new Set(images.length > 0 ? await listImagesInUse() : []);
    await removeNoteImages(images.filter(path => !inUse.has(path)));
  } catch (cleanupError) {
    console.warn("[notes] Gambar catatan gagal dibersihkan:", cleanupError);
  }
}

async function listImagesInUse(noteIds?: string[]): Promise<string[]> {
  let query = supabase.from(TABLE).select("image_paths").neq("image_paths", "{}");
  if (noteIds) query = query.in("id", noteIds);
  const { data, error } = await query;
  if (error) throw error;
  return data.flatMap(note => note.image_paths as string[]);
}

async function collectImages(noteIds: string[]): Promise<string[]> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return [];
  const groups = await Promise.all([
    listImagesInUse(noteIds),
    ...noteIds.map(noteId => listNoteImages(userId, noteId)),
  ]);
  return [...new Set(groups.flat())];
}

export async function searchNotes(query: string): Promise<NoteSearchHit[]> {
  const pattern = query.trim().replace(/[\\%_]/g, "\\$&");
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, plain_text")
    .ilike("search_text", `%${pattern}%`)
    .order("updated_at", { ascending: false })
    .limit(30);
  if (error) fail("mencari catatan", error);
  return data;
}

const pendingSaves = new Map<string, Promise<void>>();

export function trackPendingSave(id: string, save: Promise<void>): void {
  pendingSaves.set(id, save);
  void save.finally(() => {
    if (pendingSaves.get(id) === save) pendingSaves.delete(id);
  });
}
