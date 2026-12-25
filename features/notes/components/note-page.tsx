"use client";

import "./block-editor.css";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { NoteEditor } from "../editor-schema";
import { useNoteAutosave, type SaveStatus } from "../hooks/use-note-autosave";
import {
  patchNoteInList,
  useNote,
  useNoteActions,
  useNoteTree,
} from "../hooks/use-notes";
import { linkImagesForExport } from "../services/note-image-service";
import { NOTE_TEMPLATES, type NoteTemplate } from "../templates";
import type { NoteTree } from "../tree";
import { UNTITLED_NOTE, type NoteDetail, type NoteSummary } from "../types";
import { NoteActionsMenu } from "./note-actions-menu";
import { NoteIcon } from "./note-icon";
import { NoteIconPicker } from "./note-icon-picker";

function EditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat isi catatan"
      className="note-gutter space-y-3 py-3"
    >
      <Skeleton className="h-5" />
      <Skeleton className="h-5 w-5/6" />
      <Skeleton className="h-5 w-2/3" />
    </div>
  );
}

const BlockEditor = dynamic(() => import("./block-editor"), {
  ssr: false,
  loading: EditorSkeleton,
});

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Tersimpan",
  unsaved: "Belum tersimpan",
  saving: "Menyimpan…",
  error: "Gagal menyimpan",
  conflict: "Ada versi lain",
};

function Notice({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  return (
    <div
      role="alert"
      className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-sm"
    >
      <p>{children}</p>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

export function NotePage({ noteId }: { noteId: string }) {
  const { data: note, isPending, isError, error, refetch } = useNote(noteId);
  const { tree, refetch: refetchTree, ...list } = useNoteTree();
  const [reloadCount, setReloadCount] = useState(0);

  const reload = useCallback(async () => {
    const result = await refetch();
    if (result.isSuccess) setReloadCount(count => count + 1);
  }, [refetch]);

  const summary = tree.byId.get(noteId);
  const [hasRefreshedList, setHasRefreshedList] = useState(false);
  // Catatan bisa saja baru dibuat di tab atau perangkat lain.
  const isListStale = Boolean(note && !summary && list.isSuccess && !hasRefreshedList);

  useEffect(() => {
    if (isListStale) void refetchTree().then(() => setHasRefreshedList(true));
  }, [isListStale, refetchTree]);

  if (isError || list.isError) {
    return (
      <Notice
        actions={
          <Button
            variant="outline"
            onClick={() => {
              void refetch();
              void refetchTree();
            }}
            className="h-11 sm:h-9"
          >
            Coba lagi
          </Button>
        }
      >
        {error?.message ?? "Gagal memuat daftar catatan."}
      </Notice>
    );
  }
  if (isPending || list.isPending || isListStale) {
    return (
      <div className="mx-auto max-w-3xl pt-16">
        <Skeleton className="h-10 w-1/2" />
        <EditorSkeleton />
      </div>
    );
  }

  if (!note || !summary) {
    return (
      <div className="max-w-md space-y-3 py-6">
        <h1 className="text-xl font-bold">Catatan tidak ditemukan</h1>
        <p className="text-sm text-muted-foreground">
          Halaman ini mungkin sudah dihapus permanen, atau tautannya salah.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/notes" />}
          className="h-11 bg-card sm:h-9"
        >
          Kembali ke Catatan
        </Button>
      </div>
    );
  }

  return (
    <NoteDocument
      key={`${noteId}:${reloadCount}`}
      note={note}
      summary={summary}
      tree={tree}
      onReload={reload}
    />
  );
}

interface NoteDocumentProps {
  note: NoteDetail;
  summary: NoteSummary;
  tree: NoteTree;
  onReload: () => Promise<void>;
}

function NoteDocument({ note, summary, tree, onReload }: NoteDocumentProps) {
  const queryClient = useQueryClient();
  const actions = useNoteActions();
  const { status, schedule, flush, overwrite, discard } = useNoteAutosave(note);
  const [title, setTitle] = useState(note.title);
  const [isEmpty, setIsEmpty] = useState(note.content.length === 0);
  const [isUploading, setIsUploading] = useState(false);
  const editorRef = useRef<NoteEditor | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  const isEditable = tree.isVisible(note.id);
  const children = tree.childrenOf(note.id);
  const ancestors = tree.ancestorsOf(note.id);
  const trashedRoot = [...ancestors, summary].find(item => item.trashed_at);

  useEffect(() => {
    if (!note.title && note.content.length === 0) titleRef.current?.focus();
  }, [note]);

  useEffect(() => {
    if (!isUploading) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isUploading]);

  const handleReady = useCallback((editor: NoteEditor) => {
    editorRef.current = editor;
  }, []);

  const changeTitle = (value: string) => {
    const next = value.replace(/\n/g, " ");
    setTitle(next);
    patchNoteInList(queryClient, note.id, { title: next });
    schedule({ title: next });
  };

  const applyTemplate = (template: NoteTemplate) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.replaceBlocks(
      editor.document,
      editor.tryParseMarkdownToBlocks(template.markdown)
    );
    if (!title) changeTitle(template.title);
    if (!summary.icon) void actions.update(note.id, { icon: template.icon });
  };

  const exportMarkdown = async () => {
    const editor = editorRef.current;
    if (!editor) return;
    const source = editor.blocksToMarkdownLossy();
    let body: string;
    try {
      body = await linkImagesForExport(source);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunduh catatan.");
      return;
    }
    if (body !== source) toast.info("Tautan gambar di berkas ini berlaku 7 hari.");
    const name = title || UNTITLED_NOTE;
    const url = URL.createObjectURL(
      new Blob([`# ${name}\n\n${body}`], {
        type: "text/markdown",
      })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name.replace(/[\\/:*?"<>|]/g, "-")}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article>
      <header className="mb-2 flex min-h-11 items-center gap-1">
        <nav
          aria-label="Lokasi halaman"
          className="flex min-w-0 flex-1 items-center text-sm"
        >
          {ancestors.map(parent => (
            <Fragment key={parent.id}>
              <Link
                href={`/notes/${parent.id}`}
                className="flex min-h-11 min-w-0 max-w-40 items-center rounded-md px-1 text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
              >
                <span className="truncate">{parent.title || UNTITLED_NOTE}</span>
              </Link>
              <span aria-hidden="true" className="text-muted-foreground">
                /
              </span>
            </Fragment>
          ))}
          <span aria-current="page" className="truncate px-1">
            {title || UNTITLED_NOTE}
          </span>
        </nav>
        <span role="status" className="shrink-0 px-1 text-xs text-muted-foreground">
          {isUploading ? "Mengunggah gambar…" : STATUS_TEXT[status]}
        </span>
        {isEditable && (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-pressed={summary.is_favorite}
              aria-label="Favorit"
              onClick={() =>
                actions.update(note.id, { is_favorite: !summary.is_favorite })
              }
              className="size-11 sm:size-9"
            >
              <Star
                aria-hidden="true"
                className={cn(summary.is_favorite && "fill-current")}
              />
            </Button>
            <NoteActionsMenu
              note={summary}
              tree={tree}
              onExportMarkdown={exportMarkdown}
              className="size-11 sm:size-9"
            />
          </>
        )}
      </header>

      {status === "error" && (
        <Notice
          actions={
            <Button variant="outline" onClick={flush} className="h-11 sm:h-9">
              Simpan lagi
            </Button>
          }
        >
          Perubahan belum tersimpan. Jangan tutup tab ini sebelum berhasil.
        </Notice>
      )}
      {status === "conflict" && (
        <Notice
          actions={
            <>
              <Button
                variant="outline"
                className="h-11 sm:h-9"
                onClick={() => {
                  discard();
                  void onReload();
                }}
              >
                Muat versi terbaru
              </Button>
              <Button variant="outline" onClick={overwrite} className="h-11 sm:h-9">
                Timpa dengan versi ini
              </Button>
            </>
          }
        >
          Catatan ini sudah diubah di tab atau perangkat lain.
        </Notice>
      )}
      {trashedRoot && (
        <Notice
          actions={
            <Button
              variant="outline"
              onClick={() => actions.restore(trashedRoot.id)}
              className="h-11 sm:h-9"
            >
              Pulihkan
            </Button>
          }
        >
          Halaman ini ada di sampah dan tidak bisa diedit.
        </Notice>
      )}

      <div className="mx-auto max-w-3xl pt-2 sm:pt-6">
        <div className="note-gutter">
          <NoteIconPicker
            icon={summary.icon}
            disabled={!isEditable}
            onChange={icon => actions.update(note.id, { icon })}
          />
          <textarea
            ref={titleRef}
            rows={1}
            value={title}
            maxLength={300}
            readOnly={!isEditable}
            placeholder={UNTITLED_NOTE}
            aria-label="Judul catatan"
            onChange={event => changeTitle(event.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                editorRef.current?.focus();
              }
            }}
            className="field-sizing-content w-full resize-none bg-transparent text-3xl leading-tight font-bold tracking-tight outline-none placeholder:text-muted-foreground/70 sm:text-4xl"
          />
          {isEmpty && isEditable && (
            <div className="flex flex-wrap items-center gap-2 py-2 text-sm text-muted-foreground">
              Mulai dari template:
              {NOTE_TEMPLATES.map(template => (
                <Button
                  key={template.id}
                  variant="outline"
                  onClick={() => applyTemplate(template)}
                  className="h-11 bg-card text-foreground sm:h-8"
                >
                  {template.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        <BlockEditor
          noteId={note.id}
          onUploadingChange={setIsUploading}
          initialContent={note.content}
          editable={isEditable}
          onReady={handleReady}
          onChange={content => {
            setIsEmpty(editorRef.current?.isEmpty ?? false);
            schedule({ content });
          }}
          onCreateSubpage={() => void actions.create(note.id)}
        />

        {(children.length > 0 || isEditable) && (
          <section
            aria-label="Subhalaman"
            className="note-gutter border-t border-border pt-3 pb-6"
          >
            {children.map(child => (
              <Link
                key={child.id}
                href={`/notes/${child.id}`}
                className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
              >
                <NoteIcon icon={child.icon} />
                <span className="truncate">{child.title || UNTITLED_NOTE}</span>
              </Link>
            ))}
            {isEditable && (
              <Button
                variant="ghost"
                onClick={() => actions.create(note.id)}
                className="h-11 px-2 text-muted-foreground sm:h-9"
              >
                <Plus aria-hidden="true" />
                Tambah subhalaman
              </Button>
            )}
          </section>
        )}
      </div>
    </article>
  );
}
