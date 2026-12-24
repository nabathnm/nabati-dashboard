import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export interface GoogleConnection {
  user: User | null;
  /** false jika endpoint status gagal, sehingga nilai lain berasal dari sesi Supabase. */
  statusAvailable: boolean;
  connected: boolean;
  email: string | null;
  lastSyncedAt: string | null;
  calendarSyncEnabled: boolean;
}

export function findGoogleIdentity(user: User | null | undefined) {
  return user?.identities?.find(identity => identity.provider === "google");
}

export async function getGoogleConnection(): Promise<GoogleConnection> {
  const [{ data: userData }, { data: sessionData }, status] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
    fetch("/api/gmail/status", { cache: "no-store" })
      .then(response => (response.ok ? response.json() : null))
      .catch(() => null),
  ]);

  const user = userData?.user ?? null;
  const connected = Boolean(status?.connected || sessionData?.session?.provider_token);
  const identityEmail = findGoogleIdentity(user)?.identity_data?.email as
    string | undefined;

  return {
    user,
    statusAvailable: status !== null,
    connected,
    email: status?.email || identityEmail || user?.email || null,
    lastSyncedAt: status?.lastSyncedAt || (connected ? new Date().toISOString() : null),
    calendarSyncEnabled: status?.calendarSyncEnabled ?? true,
  };
}
