import type { User } from "@supabase/supabase-js";

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export function getUserProfile(user: User) {
  const meta = user.user_metadata ?? {};
  const email = user.email ?? null;

  return {
    displayName: firstText(meta.full_name, meta.name, email?.split("@")[0]) ?? "Pengguna",
    email,
    avatarUrl: firstText(meta.avatar_url, meta.picture),
  };
}
