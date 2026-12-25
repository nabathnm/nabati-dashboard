import type { SupabaseClient } from "@supabase/supabase-js";
import { requestGoogleToken } from "@/lib/google/auth";
import { SheetsError, type SheetsAuth } from "@/lib/google/sheets-client";
import { getSheetsConnection, getSheetsRefreshToken } from "@/lib/google/sheets-session";
import { decrypt, encrypt, getEncryptionKey } from "@/lib/encryption";
import { createAdminClient } from "@/lib/supabase-server";
import type { SheetsSchedule } from "../types";
import { SyncError, syncSource } from "./sync-source";

const TABLE = "sheets_schedules";
/** Vercel kadang menjalankan jadwal yang sama dua kali. */
const MIN_GAP_MS = 60 * 60 * 1000;
/** Berhenti memulai sumber baru sebelum batas 300 detik dari Vercel. */
const TIME_BUDGET_MS = 220 * 1000;

type DatabaseError = { code?: string; message: string } | null;

const isMissingTable = (error: DatabaseError) =>
  error?.code === "PGRST205" || error?.code === "42P01";

function check(error: DatabaseError): void {
  if (!error) return;
  if (isMissingTable(error)) {
    throw new SyncError(
      500,
      "Tabel jadwal belum ada. Jalankan migrasi 20261228_sheets_schedules.sql lebih dulu."
    );
  }
  console.error("[Sheets Schedule]", error.message);
  throw new SyncError(500, "Database menolak perubahan. Coba lagi.");
}

function getServerSetup() {
  const admin = createAdminClient();
  const key = getEncryptionKey();
  return admin && key && process.env.CRON_SECRET ? { admin, key } : null;
}

function requireServerSetup() {
  const setup = getServerSetup();
  if (!setup) throw new SyncError(503, "Sinkron harian belum disiapkan di server.");
  return setup;
}

export async function getSchedule(userId: string): Promise<SheetsSchedule> {
  const setup = getServerSetup();
  if (!setup)
    return { available: false, enabled: false, status: "ok", last_run_at: null };

  const { data, error } = await setup.admin
    .from(TABLE)
    .select("status, last_run_at")
    .eq("user_id", userId)
    .maybeSingle();
  check(error);
  return {
    available: true,
    enabled: Boolean(data),
    status: data?.status ?? "ok",
    last_run_at: data?.last_run_at ?? null,
  };
}

/** Menyimpan izin Google dari browser ini. onlyExisting: hanya memperbarui jadwal yang aktif. */
export async function saveSchedule(
  userId: string,
  { onlyExisting }: { onlyExisting: boolean }
): Promise<SheetsSchedule> {
  if (onlyExisting && !(await getSchedule(userId)).enabled) return getSchedule(userId);

  const { admin, key } = requireServerSetup();
  const refreshToken = await getSheetsRefreshToken();
  if (!refreshToken) {
    throw new SheetsError("not_connected", "Hubungkan Google Sheets lebih dulu.");
  }
  const { email } = await getSheetsConnection();
  const { error } = await admin.from(TABLE).upsert(
    {
      user_id: userId,
      email,
      refresh_token: encrypt(refreshToken, key, userId),
      status: "ok",
    },
    { onConflict: "user_id" }
  );
  check(error);
  return getSchedule(userId);
}

export async function deleteSchedule(userId: string): Promise<void> {
  const { error } =
    (await createAdminClient()?.from(TABLE).delete().eq("user_id", userId)) ?? {};
  if (error && !isMissingTable(error)) check(error);
}

function createStoredAuth(refreshToken: string): SheetsAuth {
  let current: string | null = null;
  return {
    async getAccessToken(forceRefresh) {
      if (!current || forceRefresh) {
        current = (await requestGoogleToken(refreshToken))?.token ?? null;
      }
      return current;
    },
    async onRevoked() {},
  };
}

interface DueSource {
  id: string;
  last_synced_at: string | null;
}

async function getDueSources(admin: SupabaseClient, userId: string) {
  const { data, error } = await admin
    .from("task_sources")
    .select("id, last_synced_at")
    .eq("user_id", userId)
    .eq("is_active", true)
    .in("status", ["ok", "error"])
    .order("last_synced_at", { nullsFirst: true });
  check(error);
  return ((data ?? []) as DueSource[]).filter(
    source =>
      !source.last_synced_at ||
      Date.now() - Date.parse(source.last_synced_at) > MIN_GAP_MS
  );
}

/** Dipanggil penjadwal. Kegagalan satu sumber tidak menghentikan sumber lain. */
export async function runSchedules() {
  const startedAt = Date.now();
  const { admin, key } = requireServerSetup();
  const { data: schedules, error } = await admin
    .from(TABLE)
    .select("user_id, refresh_token")
    .eq("status", "ok")
    .order("last_run_at", { nullsFirst: true });
  check(error);

  const summary = { synced: 0, failed: 0, expired: 0, skipped: 0 };
  for (const schedule of schedules ?? []) {
    const userId: string = schedule.user_id;
    const refreshToken = decrypt(schedule.refresh_token, key, userId);
    const auth = refreshToken ? createStoredAuth(refreshToken) : null;
    let isExpired = !auth;

    for (const source of auth ? await getDueSources(admin, userId) : []) {
      if (isExpired || Date.now() - startedAt > TIME_BUDGET_MS) {
        summary.skipped++;
        continue;
      }
      try {
        await syncSource({ supabase: admin, userId, auth: auth! }, source.id, false);
        summary.synced++;
      } catch (error) {
        summary.failed++;
        isExpired = error instanceof SheetsError && error.code === "not_connected";
      }
    }

    if (isExpired) summary.expired++;
    // Token dicocokkan agar izin yang baru diperbarui pengguna tidak ikut ditandai habis.
    const { error: saveError } = await admin
      .from(TABLE)
      .update({
        last_run_at: new Date().toISOString(),
        ...(isExpired && { status: "expired" }),
      })
      .eq("user_id", userId)
      .eq("refresh_token", schedule.refresh_token);
    if (saveError) console.error("[Sheets Schedule]", saveError.message);
  }
  return summary;
}
