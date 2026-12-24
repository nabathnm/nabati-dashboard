export const GOOGLE_COOKIES = {
  connected: "google_connected",
  email: "google_email",
  lastSynced: "google_last_synced",
  calendarSync: "google_calendar_sync",
  accessToken: "google_access_token",
  refreshToken: "google_refresh_token",
} as const;

const DAY = 60 * 60 * 24;

interface CookieOptions {
  path?: string;
  maxAge?: number;
  sameSite?: "lax";
  secure?: boolean;
  httpOnly?: boolean;
}

/** Cocok untuk cookies() maupun NextResponse.cookies. */
interface CookieWriter {
  set(name: string, value: string, options?: CookieOptions): unknown;
}

interface GoogleSession {
  accessToken?: string | null;
  refreshToken?: string | null;
  expiresIn?: number;
  email?: string | null;
}

export function saveGoogleSession(writer: CookieWriter, session: GoogleSession): void {
  const defaults: CookieOptions = {
    path: "/",
    maxAge: 30 * DAY,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  };

  writer.set(GOOGLE_COOKIES.connected, "true", defaults);
  writer.set(GOOGLE_COOKIES.lastSynced, new Date().toISOString(), defaults);
  writer.set(GOOGLE_COOKIES.calendarSync, "true", defaults);
  if (session.email) writer.set(GOOGLE_COOKIES.email, session.email, defaults);

  if (session.accessToken) {
    writer.set(GOOGLE_COOKIES.accessToken, session.accessToken, {
      ...defaults,
      httpOnly: true,
      maxAge: session.expiresIn || 3600,
    });
  }
  if (session.refreshToken) {
    writer.set(GOOGLE_COOKIES.refreshToken, session.refreshToken, {
      ...defaults,
      httpOnly: true,
      maxAge: 60 * DAY,
    });
  }
}

export function markGoogleSynced(writer: CookieWriter): void {
  writer.set(GOOGLE_COOKIES.lastSynced, new Date().toISOString(), { path: "/" });
}
