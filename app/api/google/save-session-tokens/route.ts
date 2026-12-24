import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { saveGoogleSession } from "@/lib/google/session-cookies";

export async function POST(request: Request) {
  try {
    const { provider_token, provider_refresh_token, email } = await request.json();

    if (!provider_token) {
      return NextResponse.json(
        { success: false, error: "No provider token provided" },
        { status: 400 }
      );
    }

    saveGoogleSession(await cookies(), {
      accessToken: provider_token,
      refreshToken: provider_refresh_token,
      email,
    });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save tokens";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
