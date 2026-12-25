import { z } from "zod";

const columnSchema = z.object({
  index: z.number().int().min(0).max(51),
  name: z.string().trim().min(1).max(500),
});

export const sourceConfigSchema = z.object({
  headerRow: z.number().int().min(1).max(30),
  columns: z.object({
    title: columnSchema,
    due: columnSchema.optional(),
    status: columnSchema.optional(),
    description: columnSchema.optional(),
    assignee: columnSchema.optional(),
    group: columnSchema.optional(),
    id: columnSchema.optional(),
  }),
  dateOrder: z.enum(["DMY", "MDY"]),
  statusMap: z.record(z.enum(["todo", "in_progress", "done"])),
  onlyAssignee: z.string().trim().max(200).nullable(),
});

const spreadsheetId = z.string().regex(/^[A-Za-z0-9_-]{20,}$/);
const sheetId = z.number().int().min(0);

export const inspectSchema = z.object({
  spreadsheetId,
  sheetId: sheetId.nullable(),
});

export const previewSchema = z.object({
  spreadsheetId,
  sheetId,
  config: sourceConfigSchema,
});

export const scheduleSchema = z.object({ onlyExisting: z.boolean().default(false) });

export const syncSchema = z.object({
  sourceId: z.string().uuid(),
  /** Pengguna sudah memastikan baris yang hilang memang dihapus. */
  confirmMissing: z.boolean().default(false),
});
