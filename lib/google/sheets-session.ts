import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { requestGoogleToken } from "./auth";
import type { SheetsAuth } from "./sheets-client";

export const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";

const COOKIES = {
  accessToken: "google_sheets_access_token",
  refreshToken: "google_sheets_refresh_token",
  email: "google_sheets_email",
} as const;

const REFRESH_MAX_AGE = 180 * 24 * 60 * 60;

type CookieWriter = Pick<NextResponse["cookies"], "set">;

/** Terpisah dari koneksi Calendar dan Gmail: izinnya hanya membaca spreadsheet. */
function setCookie(writer: CookieWriter, name: string, value: string, maxAge: number) {
  writer.set(name, value, {
    path: "/api/task-sources",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  });
}

export function saveSheetsSession(
  writer: CookieWriter,
  session: {
    accessToken: string;
    refreshToken?: string;
    expiresIn?: number;
    email: string;
  }
): void {
  setCookie(writer, COOKIES.accessToken, session.accessToken, session.expiresIn || 3600);
  setCookie(writer, COOKIES.email, session.email, REFRESH_MAX_AGE);
  if (session.refreshToken) {
    setCookie(writer, COOKIES.refreshToken, session.refreshToken, REFRESH_MAX_AGE);
  }
}

export async function clearSheetsSession(): Promise<void> {
  const store = await cookies();
  for (const name of Object.values(COOKIES)) setCookie(store, name, "", 0);
}

export async function getSheetsConnection(): Promise<{
  connected: boolean;
  email: string | null;
}> {
  const store = await cookies();
  const connected = store.has(COOKIES.refreshToken) || store.has(COOKIES.accessToken);
  return { connected, email: (connected && store.get(COOKIES.email)?.value) || null };
}

export async function getSheetsRefreshToken(): Promise<string | null> {
  return (await cookies()).get(COOKIES.refreshToken)?.value ?? null;
}

async function getAccessToken(forceRefresh = false): Promise<string | null> {
  const store = await cookies();
  const current = store.get(COOKIES.accessToken)?.value;
  if (current && !forceRefresh) return current;

  const refreshToken = await getSheetsRefreshToken();
  const refreshed = refreshToken ? await requestGoogleToken(refreshToken) : null;
  if (!refreshed) return null;

  setCookie(store, COOKIES.accessToken, refreshed.token, refreshed.expiresIn);
  return refreshed.token;
}

/** Izin Google milik browser yang mengirim permintaan. */
export const sessionAuth: SheetsAuth = { getAccessToken, onRevoked: clearSheetsSession };
