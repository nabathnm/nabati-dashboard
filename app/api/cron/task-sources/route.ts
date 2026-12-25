import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runSchedules } from "@/features/task-sources/services/schedule";

export const maxDuration = 300;

const digest = (text: string) => createHash("sha256").update(text).digest();

function isScheduler(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}

/** Dipanggil Vercel Cron sesuai jadwal di vercel.json. */
export async function GET(request: Request) {
  if (!isScheduler(request)) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }
  try {
    const summary = await runSchedules();
    console.info("[Sheets Schedule]", JSON.stringify(summary));
    return NextResponse.json(summary);
  } catch (error) {
    console.error("[Sheets Schedule]", error);
    return NextResponse.json({ error: "Sinkron harian gagal." }, { status: 500 });
  }
}
