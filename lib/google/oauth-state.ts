import { randomBytes } from "node:crypto";
import type { NextResponse } from "next/server";

const COOKIE_NAME = "google_oauth_state";
const COOKIE_OPTIONS = {
  path: "/api/google/callback",
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;

export type OAuthService = "default" | "sheets";

interface OAuthTarget {
  returnTo: string;
  service: OAuthService;
}

/** Nilai acak untuk parameter state, diikat ke browser yang memulai login. */
export function createOAuthState(): string {
  return randomBytes(32).toString("base64url");
}

export function setOAuthState(
  response: NextResponse,
  state: string,
  target: OAuthTarget
): void {
  response.cookies.set(COOKIE_NAME, JSON.stringify({ state, ...target }), {
    ...COOKIE_OPTIONS,
    maxAge: 10 * 60,
  });
}

export function clearOAuthState(response: NextResponse): void {
  response.cookies.set(COOKIE_NAME, "", { ...COOKIE_OPTIONS, maxAge: 0 });
}

/** Mengembalikan tujuan login, atau null jika login tidak dimulai dari browser ini. */
export function verifyOAuthState(
  cookies: { get(name: string): { value: string } | undefined },
  state: string | null
): OAuthTarget | null {
  try {
    const saved = JSON.parse(cookies.get(COOKIE_NAME)?.value ?? "");
    if (!state || saved.state !== state) return null;
    return {
      returnTo: String(saved.returnTo),
      service: saved.service === "sheets" ? "sheets" : "default",
    };
  } catch {
    return null;
  }
}
