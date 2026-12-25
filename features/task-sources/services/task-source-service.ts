import { supabase } from "@/lib/supabase";
import type {
  InspectResult,
  PreviewResult,
  SheetsSchedule,
  SourceConfig,
  SyncResult,
  TaskSource,
  TaskSourceInput,
} from "../types";

const TABLE = "task_sources";
const COLUMNS =
  "id, name, spreadsheet_id, sheet_id, sheet_title, default_category, config, is_active, status, last_error, task_count, dismissed_ids, last_synced_at, created_at";

export interface SheetsConnection {
  connected: boolean;
  email: string | null;
}

export class TaskSourceApiError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

function fail(action: string, error: { code?: string; message: string }): never {
  if (error.code === "PGRST205" || error.code === "42P01") {
    throw new Error(
      "Tabel sumber tugas belum ada di database. Jalankan migrasi 20261227_task_sources.sql lebih dulu."
    );
  }
  if (error.code === "23505") {
    throw new Error("Worksheet ini sudah terdaftar sebagai sumber tugas.");
  }
  console.error(`[task-sources] ${action}:`, error.message);
  throw new Error(`Gagal ${action}.`);
}

async function callApi<T>(
  path: string,
  { method = "POST", body }: { method?: string; body?: object } = {}
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(`/api/task-sources/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new TaskSourceApiError("offline", "Server tidak terjangkau. Cek koneksi Anda.");
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new TaskSourceApiError(
      result?.code ?? "unknown",
      result?.error ?? "Terjadi kesalahan. Coba lagi."
    );
  }
  return result;
}

export const getConnection = () =>
  callApi<SheetsConnection>("connection", { method: "GET" });

export const disconnect = () =>
  callApi<SheetsConnection>("connection", { method: "DELETE" });

export const getSchedule = () => callApi<SheetsSchedule>("schedule", { method: "GET" });

export const enableSchedule = () => callApi<SheetsSchedule>("schedule", { body: {} });

/** Mengganti izin yang tersimpan setelah Google dihubungkan ulang. */
export const renewSchedule = () =>
  callApi<SheetsSchedule>("schedule", { body: { onlyExisting: true } });

export const disableSchedule = () =>
  callApi<SheetsSchedule>("schedule", { method: "DELETE" });

export const inspectSpreadsheet = (spreadsheetId: string, sheetId: number | null) =>
  callApi<InspectResult>("inspect", { body: { spreadsheetId, sheetId } });

export const previewSource = (body: {
  spreadsheetId: string;
  sheetId: number;
  config: SourceConfig;
}) => callApi<PreviewResult>("preview", { body });

export const syncSource = (sourceId: string, confirmMissing = false) =>
  callApi<SyncResult>("sync", { body: { sourceId, confirmMissing } });

export async function listSources(): Promise<TaskSource[]> {
  const { data, error } = await supabase.from(TABLE).select(COLUMNS).order("created_at");
  if (error) fail("memuat sumber tugas", error);
  return data;
}

export async function createSource(input: TaskSourceInput): Promise<string> {
  const { data, error } = await supabase.from(TABLE).insert(input).select("id").single();
  if (error) fail("menyimpan sumber", error);
  return data.id;
}

export async function updateSource(
  id: string,
  patch: Partial<TaskSourceInput & Pick<TaskSource, "is_active" | "dismissed_ids">>
): Promise<void> {
  const { error } = await supabase.from(TABLE).update(patch).eq("id", id);
  if (error) fail("menyimpan sumber", error);
}

/** Tanpa deleteTasks, tugasnya tetap ada sebagai tugas biasa. */
export async function deleteSource(id: string, deleteTasks: boolean): Promise<void> {
  if (deleteTasks) {
    const { error } = await supabase.from("tasks").delete().eq("source_id", id);
    if (error) fail("menghapus tugas dari sumber ini", error);
  }
  const { error } = await supabase.from(TABLE).delete().eq("id", id);
  if (error) fail("menghapus sumber", error);
}
