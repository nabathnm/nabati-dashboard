import { NextResponse } from "next/server";
import { getGoogleRedirectUri, getSafeReturnUrl } from "@/lib/google/auth";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const returnTo = searchParams.get("returnTo") || "/settings";

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = getGoogleRedirectUri(origin);

  // If real Google Client ID is configured in env, redirect to Google OAuth with Calendar & Gmail scopes
  if (clientId) {
    const scopes = [
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/gmail.readonly",
    ].join(" ");

    const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${encodeURIComponent(
      scopes
    )}&access_type=offline&prompt=consent&state=${encodeURIComponent(returnTo)}`;

    return NextResponse.redirect(googleAuthUrl);
  }

  // Jika GOOGLE_CLIENT_ID belum diset di server environment
  const targetUrl = getSafeReturnUrl(returnTo, origin);
  targetUrl.searchParams.set(
    "google_error",
    "GOOGLE_CLIENT_ID belum dikonfigurasi di Environment Variables hosting (Vercel/server)."
  );
  return NextResponse.redirect(targetUrl.toString());
}
