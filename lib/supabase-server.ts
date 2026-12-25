import { createClient } from "@supabase/supabase-js";

/** Pemilik aplikasi, satu-satunya akun yang boleh memakai kredensial milik server. */
export function isOwner(userId: string): boolean {
  return Boolean(process.env.OWNER_USER_ID) && userId === process.env.OWNER_USER_ID;
}

/** Melewati RLS. Hanya untuk tugas terjadwal, dan setiap query wajib menyaring user_id. */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Verifikasi token pengguna ke Supabase. Klien yang dikembalikan tetap tunduk pada RLS. */
export async function authenticateRequest(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!url || !key || !token) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : { supabase, userId: data.user.id };
}
