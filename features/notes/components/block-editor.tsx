"use client";

import "@blocknote/mantine/style.css";

import { useEffect, useRef, type SyntheticEvent } from "react";
import { filterSuggestionItems } from "@blocknote/core";
import { BlockNoteView } from "@blocknote/mantine";
import {
  getDefaultReactSlashMenuItems,
  SuggestionMenuController,
  useCreateBlockNote,
} from "@blocknote/react";
import { ArrowDown, ArrowUp, FilePlus } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { editorDictionary } from "../editor-dictionary";
import { noteSchema, type NoteBlock, type NoteEditor } from "../editor-schema";
import {
  getImageError,
  resolveNoteImageUrl,
  uploadNoteImage,
} from "../services/note-image-service";

interface BlockEditorProps {
  noteId: string;
  initialContent: NoteBlock[];
  editable: boolean;
  onReady: (editor: NoteEditor) => void;
  onChange: (blocks: NoteBlock[]) => void;
  onCreateSubpage: () => void;
  onUploadingChange: (isUploading: boolean) => void;
}

/** BlockNote gagal diam-diam untuk berkas yang bukan gambar, jadi tolak lebih dulu. */
function rejectInvalidFiles(event: SyntheticEvent, transfer: DataTransfer | null) {
  const problem = Array.from(transfer?.files ?? [], getImageError).find(Boolean);
  if (!problem) return;
  event.preventDefault();
  event.stopPropagation();
  toast.error(problem);
}

export default function BlockEditor({
  noteId,
  initialContent,
  editable,
  onReady,
  onChange,
  onCreateSubpage,
  onUploadingChange,
}: BlockEditorProps) {
  const uploadCount = useRef(0);
  const { resolvedTheme } = useTheme();

  const uploadFile = async (file: File) => {
    uploadCount.current += 1;
    onUploadingChange(true);
    try {
      return await uploadNoteImage(noteId, file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gambar gagal diunggah.");
      throw error;
    } finally {
      uploadCount.current -= 1;
      onUploadingChange(uploadCount.current > 0);
    }
  };

  const editor = useCreateBlockNote({
    uploadFile,
    resolveFileUrl: resolveNoteImageUrl,
    schema: noteSchema,
    dictionary: editorDictionary,
    initialContent: initialContent.length > 0 ? initialContent : undefined,
    domAttributes: { editor: { "aria-label": "Isi catatan" } },
  });

  useEffect(() => onReady(editor), [editor, onReady]);

  const getSlashItems = async (query: string) =>
    filterSuggestionItems(
      [
        ...getDefaultReactSlashMenuItems(editor),
        {
          title: "Subhalaman",
          subtext: "Buat halaman baru di dalam catatan ini",
          aliases: ["page", "halaman", "subpage"],
          group: "Halaman",
          icon: <FilePlus size={18} />,
          onItemClick: onCreateSubpage,
        },
        {
          title: "Pindahkan ke atas",
          subtext: "Geser blok ini satu langkah ke atas",
          aliases: ["move up", "naik", "geser"],
          group: "Atur blok",
          icon: <ArrowUp size={18} />,
          onItemClick: () => editor.moveBlocksUp(),
        },
        {
          title: "Pindahkan ke bawah",
          subtext: "Geser blok ini satu langkah ke bawah",
          aliases: ["move down", "turun", "geser"],
          group: "Atur blok",
          icon: <ArrowDown size={18} />,
          onItemClick: () => editor.moveBlocksDown(),
        },
      ],
      query
    );

  return (
    <div
      onPasteCapture={event => rejectInvalidFiles(event, event.clipboardData)}
      onDropCapture={event => rejectInvalidFiles(event, event.dataTransfer)}
    >
      <BlockNoteView
        editor={editor}
        editable={editable}
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        slashMenu={false}
        className="note-editor"
        onChange={() => onChange(editor.document)}
      >
        <SuggestionMenuController triggerCharacter="/" getItems={getSlashItems} />
      </BlockNoteView>
    </div>
  );
}
