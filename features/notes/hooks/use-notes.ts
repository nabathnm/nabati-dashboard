import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getSnippet } from "../plain-text";
import * as noteService from "../services/note-service";
import { buildNoteTree, getLastPosition, isSelfOrDescendant } from "../tree";
import { UNTITLED_NOTE, type NoteMetaPatch, type NoteSummary } from "../types";

const LIST_KEY = ["notes", "list"];

export function useNoteTree() {
  const query = useQuery({ queryKey: LIST_KEY, queryFn: noteService.listNotes });
  const tree = useMemo(() => buildNoteTree(query.data ?? []), [query.data]);
  return { ...query, tree };
}

export function useNote(id: string) {
  return useQuery({
    queryKey: ["notes", "detail", id],
    queryFn: () => noteService.getNote(id),
    // Editor memegang isinya sendiri, jadi cache lama tidak boleh dipakai ulang.
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useNoteSearch(input: string) {
  const term = useDebouncedValue(input.trim());
  const { tree } = useNoteTree();
  const query = useQuery({
    queryKey: ["notes", "search", term],
    queryFn: () => noteService.searchNotes(term),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  const results = useMemo(
    () =>
      term.length < 2
        ? []
        : (query.data ?? []).flatMap(hit => {
            const note = tree.byId.get(hit.id);
            if (!note || !tree.isVisible(hit.id)) return [];
            return [{ note, snippet: getSnippet(hit.plain_text, term) }];
          }),
    [query.data, term, tree]
  );

  return { results, isError: query.isError, isSearching: query.isFetching };
}

export function patchNoteInList(
  queryClient: QueryClient,
  id: string,
  patch: Partial<NoteSummary>
) {
  queryClient.setQueryData<NoteSummary[]>(LIST_KEY, notes =>
    notes?.map(note => (note.id === id ? { ...note, ...patch } : note))
  );
}

export function useNoteActions() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMemo(() => {
    const showError = (error: unknown) =>
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan.");

    const refreshList = () => queryClient.invalidateQueries({ queryKey: LIST_KEY });

    const getTree = async () =>
      buildNoteTree(
        await queryClient.ensureQueryData({
          queryKey: LIST_KEY,
          queryFn: noteService.listNotes,
        })
      );

    /** Melempar error agar pemanggil bisa menampilkan kondisi gagal. */
    const insert = async (input: Parameters<typeof noteService.createNote>[0]) => {
      const note = await noteService.createNote(input);
      queryClient.setQueryData<NoteSummary[]>(LIST_KEY, notes => [
        ...(notes ?? []),
        note,
      ]);
      return note;
    };

    const createOrThrow = async (parentId: string | null = null) =>
      insert({
        parent_id: parentId,
        position: getLastPosition(await getTree(), parentId),
      });

    const create = async (parentId: string | null = null) => {
      try {
        const note = await createOrThrow(parentId);
        router.push(`/notes/${note.id}`);
      } catch (error) {
        showError(error);
      }
    };

    const update = async (id: string, patch: NoteMetaPatch) => {
      await queryClient.cancelQueries({ queryKey: LIST_KEY });
      patchNoteInList(queryClient, id, patch);
      try {
        await noteService.updateNoteMeta(id, patch);
        return true;
      } catch (error) {
        showError(error);
        void refreshList();
        return false;
      }
    };

    const duplicate = async (id: string) => {
      try {
        const [source, tree] = await Promise.all([noteService.getNote(id), getTree()]);
        const meta = tree.byId.get(id);
        if (!source || !meta) throw new Error("Catatan tidak ditemukan.");
        const copy = await insert({
          parent_id: meta.parent_id,
          position: getLastPosition(tree, meta.parent_id),
          title: `${(source.title || UNTITLED_NOTE).slice(0, 290)} (salinan)`,
          icon: meta.icon,
          content: source.content,
        });
        router.push(`/notes/${copy.id}`);
      } catch (error) {
        showError(error);
      }
    };

    const restore = async (id: string) => {
      const tree = await getTree();
      const parentId = tree.byId.get(id)?.parent_id;
      const isParentGone = Boolean(parentId && !tree.isVisible(parentId));
      return update(id, {
        trashed_at: null,
        ...(isParentGone && {
          parent_id: null,
          position: getLastPosition(tree, null),
        }),
      });
    };

    const trash = async (note: NoteSummary) => {
      if (!(await update(note.id, { trashed_at: new Date().toISOString() }))) return;
      toast.success(`"${note.title || UNTITLED_NOTE}" dipindahkan ke sampah.`, {
        action: { label: "Urungkan", onClick: () => void restore(note.id) },
      });
    };

    /** Melempar error agar dialog konfirmasi bisa menampilkannya. */
    const removeOrThrow = async (id: string) => {
      const tree = await getTree();
      const subtreeIds = [...tree.byId.keys()].filter(noteId =>
        isSelfOrDescendant(tree, noteId, id)
      );
      await noteService.deleteNote(id, subtreeIds);
      await refreshList();
    };

    return { create, createOrThrow, update, duplicate, trash, restore, removeOrThrow };
  }, [queryClient, router]);
}
