import { NextResponse } from "next/server";
import { getGoogleRedirectUri, getSafeReturnUrl } from "@/lib/google/auth";
import { createOAuthState, setOAuthState } from "@/lib/google/oauth-state";
import { SHEETS_SCOPE } from "@/lib/google/sheets-session";

const EMAIL_SCOPE = "https://www.googleapis.com/auth/userinfo.email";
const SCOPES = {
  default: [
    EMAIL_SCOPE,
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/gmail.readonly",
  ],
  sheets: [EMAIL_SCOPE, SHEETS_SCOPE],
};

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const returnTo = searchParams.get("returnTo") || "/settings";
  const service = searchParams.get("service") === "sheets" ? "sheets" : "default";

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = getGoogleRedirectUri(origin);

  if (clientId) {
    const state = createOAuthState();
    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${encodeURIComponent(
      SCOPES[service].join(" ")
    )}&access_type=offline&prompt=consent&state=${state}`;

    const response = NextResponse.redirect(googleAuthUrl);
    setOAuthState(response, state, { returnTo, service });
    return response;
  }

  // Jika GOOGLE_CLIENT_ID belum diset di server environment
  const targetUrl = getSafeReturnUrl(returnTo, origin);
  targetUrl.searchParams.set(
    "google_error",
    "GOOGLE_CLIENT_ID belum dikonfigurasi di Environment Variables hosting (Vercel/server)."
  );
  return NextResponse.redirect(targetUrl.toString());
}
