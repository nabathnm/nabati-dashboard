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

export async function refreshAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken =
    cookieStore.get(GOOGLE_COOKIES.refreshToken)?.value ||
    process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) return null;

  try {
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    if (!res.ok) return null;

    const data = await res.json();
    if (!data.access_token) return null;

    cookieStore.set(GOOGLE_COOKIES.accessToken, data.access_token, {
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: data.expires_in || 3600,
    });
    return data.access_token;
  } catch {
    return null;
  }
}

/** Urutan sumber token: header Authorization, cookie, lalu refresh token. */
export async function getServerAccessToken(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization");
  const bearer = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (bearer && bearer !== "undefined" && bearer !== "null") return bearer;

  const cookieStore = await cookies();
  return cookieStore.get(GOOGLE_COOKIES.accessToken)?.value || refreshAccessToken();
}
