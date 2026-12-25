import { NextResponse, type NextRequest } from "next/server";
import {
  getGoogleRedirectUri,
  getSafeReturnUrl,
  GOOGLE_TOKEN_URL,
} from "@/lib/google/auth";
import { clearOAuthState, verifyOAuthState } from "@/lib/google/oauth-state";
import { saveGoogleSession } from "@/lib/google/session-cookies";
import { saveSheetsSession, SHEETS_SCOPE } from "@/lib/google/sheets-session";

const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v2/userinfo";

/** State hanya berlaku sekali, jadi cookie-nya dihapus apa pun hasilnya. */
export async function GET(request: NextRequest) {
  const response = await handleCallback(request);
  clearOAuthState(response);
  return response;
}

async function handleCallback(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  // Diperiksa paling awal agar kode dari akun Google orang lain tidak pernah ditukar.
  const target = verifyOAuthState(request.cookies, searchParams.get("state"));
  if (!target) {
    return NextResponse.redirect(
      `${origin}/settings?google_error=${encodeURIComponent(
        "Permintaan login tidak dikenali atau sudah kedaluwarsa. Coba hubungkan lagi."
      )}`
    );
  }

  const isSheets = target.service === "sheets";
  const redirectWithError = (message: string) => {
    // Koneksi biasa selalu melaporkan kesalahan di Pengaturan.
    const url = getSafeReturnUrl(isSheets ? target.returnTo : "/settings", origin);
    url.searchParams.set("google_error", message);
    return NextResponse.redirect(url);
  };

  if (error || !code) {
    const errorMsg = error || "Tidak ada kode otorisasi yang diberikan oleh Google";
    return redirectWithError(errorMsg);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = getGoogleRedirectUri(origin);

  if (!clientId || !clientSecret) {
    return redirectWithError(
      "Google Client ID atau Client Secret belum dikonfigurasi di server (.env.local)"
    );
  }

  try {
    // 1. Tukar authorization code dengan access token & refresh token
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errData = await tokenRes.json().catch(() => ({}));
      const reason =
        errData.error_description || errData.error || "Gagal menukar token dengan Google";
      return redirectWithError(reason);
    }

    const tokens = await tokenRes.json();
    const { access_token, refresh_token, expires_in } = tokens;

    // 2. Ambil informasi email user
    let userEmail = "connected@gmail.com";
    if (access_token) {
      try {
        const userInfoRes = await fetch(GOOGLE_USERINFO_URL, {
          headers: { Authorization: `Bearer ${access_token}` },
        });
        if (userInfoRes.ok) {
          const userInfo = await userInfoRes.json();
          userEmail = userInfo.email || userEmail;
        }
      } catch {
        // Abaikan jika info user gagal diambil
      }
    }

    // 3. Simpan status dan token ke cookies
    const targetUrl = getSafeReturnUrl(target.returnTo, origin);

    if (isSheets) {
      // Pengguna bisa saja tidak mencentang izin membaca spreadsheet.
      if (!String(tokens.scope).split(" ").includes(SHEETS_SCOPE)) {
        return redirectWithError("Izin membaca Google Sheets belum dicentang.");
      }
      targetUrl.searchParams.set("sheets", "connected");
      const response = NextResponse.redirect(targetUrl);
      saveSheetsSession(response.cookies, {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in,
        email: userEmail,
      });
      return response;
    }

    targetUrl.searchParams.set("google", "connected");
    targetUrl.searchParams.set("calendar", "synced");

    const response = NextResponse.redirect(targetUrl.toString());

    saveGoogleSession(response.cookies, {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn: expires_in,
      email: userEmail,
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan internal";
    return redirectWithError(message);
  }
}
