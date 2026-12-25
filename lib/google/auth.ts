import { cookies } from "next/headers";
import { GOOGLE_COOKIES } from "./session-cookies";

export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export function getGoogleRedirectUri(origin: string): string {
  const configured = process.env.GOOGLE_REDIRECT_URI;
  // Konfigurasi localhost diabaikan saat aplikasi berjalan di domain lain.
  const isStaleLocalhost =
    configured?.includes("localhost") && !origin.includes("localhost");
  return configured && !isStaleLocalhost ? configured : `${origin}/api/google/callback`;
}

/** Mencegah open redirect lewat parameter returnTo atau state OAuth. */
export function getSafeReturnUrl(path: string, origin: string): URL {
  try {
    const url = new URL(path, origin);
    if (url.origin === origin) return url;
  } catch {
    // Path tidak valid diperlakukan sama dengan origin asing.
  }
  return new URL("/settings", origin);
}

/** Header untuk token Google. Authorization dipakai token login Supabase. */
const GOOGLE_TOKEN_HEADER = "x-google-token";
const TOKEN_TIMEOUT_MS = 15_000;

/** Google sedang tidak bisa dihubungi. Izinnya belum tentu habis. */
export class TokenUnavailableError extends Error {}

/** null berarti izin sudah dicabut atau habis, jadi pengguna harus menghubungkan ulang. */
export async function requestGoogleToken(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new TokenUnavailableError();

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(TOKEN_TIMEOUT_MS),
  }).catch(() => null);
  const data: { access_token?: string; expires_in?: number; error?: string } | null =
    (await res?.json().catch(() => null)) ?? null;

  if (res?.ok && data?.access_token) {
    return { token: data.access_token, expiresIn: data.expires_in || 3600 };
  }
  if (data?.error === "invalid_grant") return null;
  throw new TokenUnavailableError();
}

export async function requestAccessToken(refreshToken: string) {
  return requestGoogleToken(refreshToken).catch(() => null);
}

/** allowServerToken hanya boleh true untuk pemilik aplikasi. */
export async function refreshAccessToken(
  allowServerToken: boolean
): Promise<string | null> {
  const cookieStore = await cookies();
  const ownToken = cookieStore.get(GOOGLE_COOKIES.refreshToken)?.value;
  const fromCookie = ownToken ? await requestAccessToken(ownToken) : null;
  if (fromCookie) {
    cookieStore.set(GOOGLE_COOKIES.accessToken, fromCookie.token, {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: fromCookie.expiresIn,
    });
    return fromCookie.token;
  }

  // Token dari kredensial server tidak boleh dikirim ke browser, termasuk lewat cookie.
  const serverToken = process.env.GOOGLE_REFRESH_TOKEN;
  if (!allowServerToken || !serverToken) return null;
  return (await requestAccessToken(serverToken))?.token ?? null;
}

/** Urutan sumber token: header, cookie, lalu refresh token. */
export async function getServerAccessToken(
  request: Request,
  allowServerToken: boolean
): Promise<string | null> {
  const cookieStore = await cookies();
  return (
    request.headers.get(GOOGLE_TOKEN_HEADER) ||
    cookieStore.get(GOOGLE_COOKIES.accessToken)?.value ||
    refreshAccessToken(allowServerToken)
  );
}
