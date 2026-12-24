import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServerAccessToken } from "@/lib/google/auth";
import {
  createCalendarClient,
  formatGoogleError,
  getCalendarId,
} from "@/lib/google/calendar-client";
import { getThreeMonthRange } from "@/lib/google/date-range";
import { GOOGLE_COOKIES, markGoogleSynced } from "@/lib/google/session-cookies";

interface GoogleEvent {
  id?: string;
  htmlLink?: string;
  start?: { dateTime?: string; date?: string };
}

// 403 ikut di-refresh karena provider_token dari Supabase bisa saja read-only.
const WRITE_REFRESH_STATUSES = [401, 403];

function errorResponse(error: string, status: number, extra: object = {}) {
  return NextResponse.json({ success: false, error, ...extra }, { status });
}

function notConnectedResponse(extra: object = {}) {
  return errorResponse(
    "Akun Google belum terhubung atau sesi telah berakhir. Silakan hubungkan akun Google di Pengaturan.",
    401,
    { connected: false, ...extra }
  );
}

function unexpectedError(err: unknown) {
  return errorResponse(err instanceof Error ? err.message : "Internal Server Error", 500);
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

const getStart = (event: GoogleEvent) => event.start?.dateTime || event.start?.date || "";

async function listEvents(request: Request, searchParams: URLSearchParams) {
  const calendarFetch = await createCalendarClient(request);
  if (!calendarFetch) return notConnectedResponse({ items: [] });

  const defaultRange = getThreeMonthRange();
  const timeMin = searchParams.get("timeMin") || defaultRange.timeMin;
  const timeMax = searchParams.get("timeMax") || defaultRange.timeMax;
  const query = new URLSearchParams({
    singleEvents: "true",
    showDeleted: "true",
    maxResults: searchParams.get("maxResults") || "250",
    timeMin,
    timeMax,
  });

  const res = await calendarFetch(`?${query}`);
  const data = await readJson(res);
  if (!res.ok) {
    return errorResponse(formatGoogleError(data, res.status), res.status, {
      details: data,
      items: [],
    });
  }

  const items: GoogleEvent[] = Array.isArray(data.items) ? data.items : [];
  items.sort((a, b) => getStart(a).localeCompare(getStart(b)));
  markGoogleSynced(await cookies());

  return NextResponse.json({
    success: true,
    items,
    total: items.length,
    timeMin,
    timeMax,
  });
}

/** Status koneksi, atau daftar event jika query list=true. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("list") === "true")
      return await listEvents(request, searchParams);

    const cookieStore = await cookies();
    const hasToken = Boolean(await getServerAccessToken(request));

    return NextResponse.json({
      status: "ok",
      connected: hasToken || cookieStore.get(GOOGLE_COOKIES.connected)?.value === "true",
      hasToken,
      mode: hasToken ? "live" : "not_connected",
      email: cookieStore.get(GOOGLE_COOKIES.email)?.value || null,
      calendarId: getCalendarId(),
      lastSynced: cookieStore.get(GOOGLE_COOKIES.lastSynced)?.value || null,
      hasEnvClientId: Boolean(process.env.GOOGLE_CLIENT_ID),
      hasEnvClientSecret: Boolean(process.env.GOOGLE_CLIENT_SECRET),
      hasEnvRefreshToken: Boolean(process.env.GOOGLE_REFRESH_TOKEN),
    });
  } catch (err: unknown) {
    return unexpectedError(err);
  }
}

export async function POST(request: Request) {
  try {
    const { payload } = await request.json();
    const calendarFetch = await createCalendarClient(request);
    if (!calendarFetch) return notConnectedResponse();

    const res = await calendarFetch("", {
      method: "POST",
      body: payload,
      refreshOn: WRITE_REFRESH_STATUSES,
    });
    const data = await readJson(res);
    if (!res.ok) {
      console.error(`[Google Calendar] POST gagal, HTTP ${res.status}:`, data);
      return errorResponse(formatGoogleError(data, res.status), res.status, {
        details: data,
      });
    }

    markGoogleSynced(await cookies());
    return NextResponse.json({
      success: true,
      eventId: data.id,
      htmlLink: data.htmlLink,
      mode: "live",
    });
  } catch (err: unknown) {
    return unexpectedError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const { eventId, payload } = await request.json();
    if (!eventId) return errorResponse("eventId diperlukan", 400);

    const calendarFetch = await createCalendarClient(request);
    if (!calendarFetch) return notConnectedResponse();

    let res = await calendarFetch(`/${encodeURIComponent(eventId)}`, {
      method: "PATCH",
      body: payload,
      refreshOn: WRITE_REFRESH_STATUSES,
    });

    // Event hilang (404) atau format eventId lama (400): buat ulang agar push tidak gagal permanen.
    if (res.status === 404 || res.status === 400) {
      res = await calendarFetch("", { method: "POST", body: payload, refreshOn: [] });
    }

    const data = await readJson(res);
    if (!res.ok) return errorResponse(formatGoogleError(data, res.status), res.status);

    markGoogleSynced(await cookies());
    return NextResponse.json({
      success: true,
      eventId: data.id || eventId,
      htmlLink: data.htmlLink,
      mode: "live",
    });
  } catch (err: unknown) {
    return unexpectedError(err);
  }
}

/** Menghapus berdasarkan eventId, atau mencari event lewat taskId di extendedProperties. */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const eventId = searchParams.get("eventId");
    const taskId = searchParams.get("taskId");
    if (!eventId && !taskId) return errorResponse("eventId atau taskId diperlukan", 400);

    const calendarFetch = await createCalendarClient(request);
    if (!calendarFetch) return notConnectedResponse();

    const deleteEvent = (id: string) =>
      calendarFetch(`/${encodeURIComponent(id)}`, { method: "DELETE" });

    let isDeleted = false;
    if (eventId) {
      const res = await deleteEvent(eventId);
      isDeleted = res.ok || res.status === 404 || res.status === 410;
    }

    if (!isDeleted && taskId) {
      const query = new URLSearchParams({
        privateExtendedProperty: `nabatu_task_id=${taskId}`,
      });
      const res = await calendarFetch(`?${query}`);
      if (res.ok) {
        const { items = [] } = (await readJson(res)) as { items?: { id: string }[] };
        for (const item of items) await deleteEvent(item.id);
      }
    }

    markGoogleSynced(await cookies());
    return NextResponse.json({ success: true, mode: "live" });
  } catch (err: unknown) {
    return unexpectedError(err);
  }
}
