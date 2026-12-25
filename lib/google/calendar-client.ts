import { getServerAccessToken, refreshAccessToken } from "./auth";

const GOOGLE_CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3";

export function getCalendarId(): string {
  return process.env.GOOGLE_CALENDAR_ID || "primary";
}

export interface CalendarRequest {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** Status yang memicu satu kali refresh token lalu request diulang. */
  refreshOn?: number[];
}

/** Mengembalikan null jika tidak ada token Google yang bisa dipakai. */
export async function createCalendarClient(request: Request, allowServerToken: boolean) {
  const initialToken = await getServerAccessToken(request, allowServerToken);
  if (!initialToken) return null;

  let token: string = initialToken;
  const baseUrl = `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(getCalendarId())}/events`;

  const send = (path: string, { method = "GET", body }: CalendarRequest) =>
    fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  return async function calendarFetch(path: string, options: CalendarRequest = {}) {
    const res = await send(path, options);
    if (!(options.refreshOn ?? [401]).includes(res.status)) return res;

    const refreshedToken = await refreshAccessToken(allowServerToken);
    if (!refreshedToken || refreshedToken === token) return res;
    token = refreshedToken;
    return send(path, options);
  };
}

export function formatGoogleError(data: unknown, status: number): string {
  const { error, message } = (data ?? {}) as {
    error?: { message?: string };
    message?: string;
  };
  const rawMessage = error?.message || message || "Gagal menghubungi Google Calendar API";

  if (status === 403 && /has not been used|disabled/.test(rawMessage)) {
    return "Google Calendar API belum diaktifkan di Google Cloud Console. Silakan buka Google Cloud Console > APIs & Services > Library > cari 'Google Calendar API' lalu klik 'ENABLE'.";
  }
  if (
    status === 403 &&
    /Insufficient Permission|insufficient authentication scopes/.test(rawMessage)
  ) {
    return "Izin Google Calendar belum dicentang/diberikan saat login Google. Silakan buka Pengaturan, putuskan koneksi, lalu hubungkan kembali dan pastikan mencentang semua izin akses kalender.";
  }
  if (status === 401) {
    return "Sesi autentikasi Google telah berakhir. Silakan hubungkan ulang akun Google di menu Pengaturan.";
  }
  return rawMessage;
}
