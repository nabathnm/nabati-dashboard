import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getNote,
  NoteConflictError,
  saveNoteDraft,
  trackPendingSave,
} from "../services/note-service";
import type { NoteDetail, NoteDraft } from "../types";
import { patchNoteInList } from "./use-notes";

const SAVE_DELAY_MS = 800;

export type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "conflict";

export function useNoteAutosave(note: NoteDetail) {
  const { id, version: initialVersion } = note;
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<SaveStatus>("saved");

  const version = useRef(initialVersion);
  const pending = useRef<NoteDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isSaving = useRef(false);
  const hasConflict = useRef(false);
  const isMounted = useRef(true);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (isSaving.current || hasConflict.current || !pending.current) return;

    const run = async () => {
      isSaving.current = true;
      setStatus("saving");
      // Simpan satu per satu agar nomor versi selalu berurutan.
      while (pending.current) {
        const draft: NoteDraft = pending.current;
        pending.current = null;
        try {
          const saved = await saveNoteDraft(id, version.current, draft);
          version.current = saved.version;
          patchNoteInList(queryClient, id, { updated_at: saved.updated_at });
        } catch (error) {
          pending.current = { ...draft, ...(pending.current ?? {}) };
          hasConflict.current = error instanceof NoteConflictError;
          setStatus(hasConflict.current ? "conflict" : "error");
          isSaving.current = false;
          if (!isMounted.current) {
            toast.error("Perubahan terakhir pada catatan sebelumnya gagal disimpan.");
          }
          return;
        }
      }
      isSaving.current = false;
      setStatus("saved");
    };
    trackPendingSave(id, run());
  }, [id, queryClient]);

  const schedule = useCallback(
    (change: NoteDraft) => {
      pending.current = { ...pending.current, ...change };
      if (hasConflict.current) return;
      setStatus("unsaved");
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush]
  );

  /** Simpan versi di layar ini di atas versi server. */
  const overwrite = useCallback(async () => {
    try {
      const latest = await getNote(id);
      if (!latest) throw new Error("Catatan ini sudah dihapus permanen.");
      version.current = latest.version;
      hasConflict.current = false;
      flush();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan catatan.");
    }
  }, [flush, id]);

  const discard = useCallback(() => {
    clearTimeout(timer.current);
    pending.current = null;
  }, []);

  useEffect(() => {
    isMounted.current = true;
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (pending.current || isSaving.current) event.preventDefault();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("online", flush);
    return () => {
      isMounted.current = false;
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("online", flush);
      flush();
    };
  }, [flush]);

  return { status, schedule, flush, overwrite, discard };
}
