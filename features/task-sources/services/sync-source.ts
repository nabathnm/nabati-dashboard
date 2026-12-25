import type { SupabaseClient } from "@supabase/supabase-js";
import { SheetsError, type SheetsAuth } from "@/lib/google/sheets-client";
import { planSync, type ExistingTask } from "../plan-sync";
import { sourceConfigSchema } from "../schemas";
import type { SourceStatus, SyncResult, TaskSource } from "../types";
import { MappingError, readTasksFromSheet } from "./sheet-reader";

const PAGE_SIZE = 1000;
const WRITE_BATCH = 500;
const LOCK_MS = 5 * 60 * 1000;
const TASK_COLUMNS =
  "id, external_id, title, description, due_date, progress, is_completed, source_data, source_missing_at";

export class SyncError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

class MissingRowsError extends SyncError {}

function check(error: { message: string } | null): void {
  if (!error) return;
  console.error("[Task Sources]", error.message);
  throw new SyncError(500, "Database menolak perubahan. Coba lagi.");
}

export interface SyncContext {
  /** Klien pengguna, atau klien admin saat dijalankan penjadwal. */
  supabase: SupabaseClient;
  userId: string;
  auth: SheetsAuth;
}

/** Mengunci sumber agar dua tab tidak mengimpor baris yang sama bersamaan. */
async function lockSource(
  { supabase, userId }: SyncContext,
  id: string
): Promise<TaskSource> {
  const staleBefore = new Date(Date.now() - LOCK_MS).toISOString();
  const { data, error } = await supabase
    .from("task_sources")
    .update({ sync_started_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId)
    .or(`sync_started_at.is.null,sync_started_at.lt.${staleBefore}`)
    .select()
    .maybeSingle();
  check(error);
  if (data) return data;

  const { data: exists } = await supabase
    .from("task_sources")
    .select("id")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  throw exists
    ? new SyncError(409, "Sumber ini sedang disinkronkan. Tunggu sebentar.")
    : new SyncError(404, "Sumber tidak ditemukan.");
}

async function getExistingTasks(
  supabase: SupabaseClient,
  sourceId: string
): Promise<ExistingTask[]> {
  const tasks: ExistingTask[] = [];
  while (true) {
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_COLUMNS)
      .eq("source_id", sourceId)
      .order("id")
      .range(tasks.length, tasks.length + PAGE_SIZE - 1);
    check(error);
    if (!data?.length) return tasks;
    tasks.push(...(data as ExistingTask[]));
  }
}

function getFailedStatus(error: unknown): SourceStatus {
  if (error instanceof MissingRowsError) return "missing_rows";
  return error instanceof MappingError ? "needs_review" : "error";
}

async function runSync(
  { supabase, userId, auth }: SyncContext,
  source: TaskSource,
  confirmMissing: boolean
): Promise<SyncResult & { sheetTitle: string }> {
  const config = sourceConfigSchema.safeParse(source.config);
  if (!config.success) throw new MappingError("Pengaturan kolom tidak sah. Pilih ulang.");

  const sheet = await readTasksFromSheet(
    auth,
    source.spreadsheet_id,
    source.sheet_id,
    config.data
  );
  const now = new Date();
  const plan = planSync(
    sheet.rows,
    await getExistingTasks(supabase, source.id),
    source.dismissed_ids,
    now
  );
  if (plan.suspicious && !confirmMissing) {
    throw new MissingRowsError(
      422,
      `${plan.missing.length} tugas tidak ditemukan lagi di sheet, jadi sinkron dihentikan. Lanjutkan hanya jika barisnya memang sudah dihapus.`
    );
  }

  const owner = { user_id: userId, source_id: source.id };
  for (let i = 0; i < plan.inserts.length; i += WRITE_BATCH) {
    const rows = plan.inserts
      .slice(i, i + WRITE_BATCH)
      .map(task => ({ ...task, ...owner, category: source.default_category }));
    // Baris yang sudah masuk dari sinkron yang terputus dilewati.
    const { error } = await supabase
      .from("tasks")
      .upsert(rows, { onConflict: "source_id,external_id", ignoreDuplicates: true });
    check(error);
  }

  const changed = [...plan.updates, ...plan.missing];
  for (let i = 0; i < changed.length; i += WRITE_BATCH) {
    const rows = changed
      .slice(i, i + WRITE_BATCH)
      .map(task => ({ ...task, ...owner, updated_at: now.toISOString() }));
    const { error } = await supabase.from("tasks").upsert(rows, { onConflict: "id" });
    check(error);
  }

  return {
    inserted: plan.inserts.length,
    updated: plan.updates.length,
    missing: plan.missing.length,
    total: sheet.rows.filter(row => !source.dismissed_ids.includes(row.externalId))
      .length,
    sheetTitle: sheet.sheetTitle,
  };
}

export async function syncSource(
  context: SyncContext,
  sourceId: string,
  confirmMissing: boolean
): Promise<SyncResult> {
  const { supabase } = context;
  const source = await lockSource(context, sourceId);
  const finish = async (patch: object) => {
    const { error } = await supabase
      .from("task_sources")
      .update({ ...patch, sync_started_at: null })
      .eq("id", sourceId);
    if (error) console.error("[Task Sources]", error.message);
  };

  try {
    const { sheetTitle, ...result } = await runSync(context, source, confirmMissing);
    await finish({
      status: "ok",
      last_error: null,
      sheet_title: sheetTitle,
      task_count: result.total,
      last_synced_at: new Date().toISOString(),
    });
    return result;
  } catch (error) {
    // Koneksi Google berlaku per perangkat, jadi bukan kesalahan sumbernya.
    const isConnection = error instanceof SheetsError && error.code === "not_connected";
    await finish(
      isConnection
        ? {}
        : {
            status: getFailedStatus(error),
            last_error: error instanceof Error ? error.message : "Sinkron gagal.",
          }
    );
    throw error;
  }
}
