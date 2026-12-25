import type { TaskCategory } from "@/features/tasks/types";

export type StatusValue = "todo" | "in_progress" | "done";
export type DateOrder = "DMY" | "MDY";

/** Huruf kolom (lewat index) dan nama header disimpan bersama agar kolom boleh bergeser. */
export interface ColumnRef {
  index: number;
  name: string;
}

export type SourceField =
  "title" | "due" | "status" | "description" | "assignee" | "group" | "id";

export interface SourceConfig {
  headerRow: number;
  columns: { title: ColumnRef } & Partial<Record<SourceField, ColumnRef>>;
  dateOrder: DateOrder;
  statusMap: Record<string, StatusValue>;
  onlyAssignee: string | null;
}

/** needs_review: kolom harus dipilih ulang. missing_rows: banyak baris hilang sekaligus. */
export type SourceStatus = "ok" | "needs_review" | "missing_rows" | "error";

export interface TaskSource {
  id: string;
  name: string;
  spreadsheet_id: string;
  sheet_id: number;
  sheet_title: string;
  default_category: TaskCategory;
  config: SourceConfig;
  is_active: boolean;
  status: SourceStatus;
  last_error: string | null;
  task_count: number;
  dismissed_ids: string[];
  last_synced_at: string | null;
  created_at: string;
}

export type TaskSourceInput = Pick<
  TaskSource,
  "name" | "spreadsheet_id" | "sheet_id" | "sheet_title" | "default_category" | "config"
>;

/** Nilai terakhir dari sheet, tersimpan di tasks.source_data. */
export interface SourceData {
  row: number;
  title: string;
  description: string | null;
  due: string | null;
  dueRaw: string | null;
  /** null jika kolom status tidak dipetakan. */
  progress: number | null;
  status: string | null;
  assignee: string | null;
  group: string | null;
}

/** Sinkron harian yang berjalan tanpa membuka aplikasi. */
export interface SheetsSchedule {
  /** false jika variabel server untuk jadwal belum diisi. */
  available: boolean;
  enabled: boolean;
  status: "ok" | "expired";
  last_run_at: string | null;
}

export interface SheetInfo {
  sheetId: number;
  title: string;
}

export interface InspectResult {
  spreadsheetId: string;
  title: string;
  sheets: SheetInfo[];
  sheetId: number;
  /** Baris teratas worksheet, sudah diformat seperti yang terlihat di Google Sheets. */
  rows: string[][];
}

export interface PreviewResult {
  tasks: SourceData[];
  total: number;
  skippedWithoutTitle: number;
  skippedOtherAssignee: number;
  unknownStatuses: string[];
  invalidDates: { row: number; value: string }[];
  guessedYears: number;
  duplicates: number;
}

export interface SyncResult {
  inserted: number;
  updated: number;
  missing: number;
  total: number;
}
