import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { GOOGLE_COOKIES } from "@/lib/google/session-cookies";

export async function POST() {
  const cookieStore = await cookies();
  Object.values(GOOGLE_COOKIES).forEach(name => cookieStore.delete(name));

  return NextResponse.json({
    success: true,
    message: "Koneksi Google berhasil diputus.",
  });
}
