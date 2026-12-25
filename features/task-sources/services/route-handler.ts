import { NextResponse } from "next/server";
import type { z } from "zod";
import { SheetsError, type SheetsErrorCode } from "@/lib/google/sheets-client";
import { authenticateRequest } from "@/lib/supabase-server";
import { MappingError } from "./sheet-reader";
import { SyncError } from "./sync-source";

const SHEETS_STATUS: Record<SheetsErrorCode, number> = {
  not_connected: 403,
  no_access: 403,
  not_found: 404,
  unsupported: 422,
  too_large: 422,
  unavailable: 502,
};

type Auth = NonNullable<Awaited<ReturnType<typeof authenticateRequest>>>;

const fail = (status: number, code: string, error: string) =>
  NextResponse.json({ code, error }, { status });

/** Login, validasi body, dan pesan error yang seragam untuk semua route sumber tugas. */
export function handleRequest<S extends z.ZodTypeAny>(
  schema: S | null,
  handler: (input: z.output<S>, auth: Auth) => Promise<unknown>
) {
  return async (request: Request) => {
    try {
      const auth = await authenticateRequest(request);
      if (!auth)
        return fail(401, "unauthenticated", "Sesi Anda sudah berakhir. Masuk lagi.");

      const parsed = schema?.safeParse(await request.json().catch(() => null));
      if (parsed && !parsed.success) {
        return fail(400, "invalid", "Data yang dikirim tidak lengkap.");
      }
      return NextResponse.json(await handler(parsed?.data, auth));
    } catch (error) {
      if (error instanceof SheetsError) {
        return fail(SHEETS_STATUS[error.code], error.code, error.message);
      }
      if (error instanceof MappingError) return fail(422, "needs_review", error.message);
      if (error instanceof SyncError) return fail(error.status, "sync", error.message);
      console.error("[Task Sources]", error);
      return fail(500, "unknown", "Terjadi kesalahan. Coba lagi.");
    }
  };
}
