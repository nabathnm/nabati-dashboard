import { BlockNoteSchema, defaultBlockSpecs } from "@blocknote/core";

// Penyimpanan catatan hanya menerima gambar.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { video: _video, audio: _audio, file: _file, ...blockSpecs } = defaultBlockSpecs;

export const noteSchema = BlockNoteSchema.create({ blockSpecs });

export type NoteEditor = typeof noteSchema.BlockNoteEditor;
export type NoteBlock = typeof noteSchema.Block;
