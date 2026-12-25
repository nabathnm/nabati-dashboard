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
import { authenticateRequest, isOwner } from "@/lib/supabase-server";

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

type RouteHandler = (request: Request, allowServerToken: boolean) => Promise<Response>;

/** Setiap method wajib lewat sini agar tidak ada yang lolos tanpa login. */
function withAuth(handler: RouteHandler) {
  return async (request: Request) => {
    try {
      const auth = await authenticateRequest(request);
      if (!auth) return errorResponse("Sesi Anda sudah berakhir. Masuk lagi.", 401);
      return await handler(request, isOwner(auth.userId));
    } catch (err: unknown) {
      return unexpectedError(err);
    }
  };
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

const LIST_FIELDS =
  "nextPageToken,items(id,status,summary,description,htmlLink,colorId,start,end,extendedProperties/private)";
const MAX_LIST_PAGES = 10;

const getStart = (event: GoogleEvent) => event.start?.dateTime || event.start?.date || "";

async function listEvents(
  request: Request,
  searchParams: URLSearchParams,
  allowServerToken: boolean
) {
  const calendarFetch = await createCalendarClient(request, allowServerToken);
  if (!calendarFetch) return notConnectedResponse({ items: [] });

  const defaultRange = getThreeMonthRange();
  const timeMin = searchParams.get("timeMin") || defaultRange.timeMin;
  const timeMax = searchParams.get("timeMax") || defaultRange.timeMax;
  const query = new URLSearchParams({
    singleEvents: "true",
    showDeleted: "true",
    maxResults: "2500",
    fields: LIST_FIELDS,
    timeMin,
    timeMax,
  });

  // Daftar harus utuh atau gagal: Sinkron menghapus tugas yang event-nya tidak ada di sini.
  const items: GoogleEvent[] = [];
  for (let page = 1; ; page++) {
    const res = await calendarFetch(`?${query}`);
    const data = await readJson(res);
    if (!res.ok) {
      return errorResponse(formatGoogleError(data, res.status), res.status, {
        details: data,
        items: [],
      });
    }
    if (!Array.isArray(data.items)) {
      return errorResponse("Jawaban Google Calendar tidak lengkap. Coba lagi.", 502);
    }

    items.push(...data.items);
    if (typeof data.nextPageToken !== "string") break;
    if (page === MAX_LIST_PAGES) {
      return errorResponse(
        "Event di rentang ini terlalu banyak untuk disinkronkan.",
        422
      );
    }
    query.set("pageToken", data.nextPageToken);
  }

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
export const GET = withAuth(async (request, allowServerToken) => {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("list") === "true")
    return await listEvents(request, searchParams, allowServerToken);

  const cookieStore = await cookies();
  const hasToken = Boolean(await getServerAccessToken(request, allowServerToken));

  return NextResponse.json({
    status: "ok",
    connected: hasToken || cookieStore.get(GOOGLE_COOKIES.connected)?.value === "true",
    hasToken,
    mode: hasToken ? "live" : "not_connected",
    email: cookieStore.get(GOOGLE_COOKIES.email)?.value || null,
    calendarId: getCalendarId(),
    lastSynced: cookieStore.get(GOOGLE_COOKIES.lastSynced)?.value || null,
  });
});

export const POST = withAuth(async (request, allowServerToken) => {
  const { payload } = await request.json();
  const calendarFetch = await createCalendarClient(request, allowServerToken);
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
});

export const PATCH = withAuth(async (request, allowServerToken) => {
  const { eventId, payload } = await request.json();
  if (!eventId) return errorResponse("eventId diperlukan", 400);

  const calendarFetch = await createCalendarClient(request, allowServerToken);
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
});

/** Menghapus berdasarkan eventId, atau mencari event lewat taskId di extendedProperties. */
export const DELETE = withAuth(async (request, allowServerToken) => {
  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId");
  const taskId = searchParams.get("taskId");
  if (!eventId && !taskId) return errorResponse("eventId atau taskId diperlukan", 400);

  const calendarFetch = await createCalendarClient(request, allowServerToken);
  if (!calendarFetch) return notConnectedResponse();

  const deleteEvent = async (id: string) => {
    const res = await calendarFetch(`/${encodeURIComponent(id)}`, {
      method: "DELETE",
      refreshOn: WRITE_REFRESH_STATUSES,
    });
    // 404 dan 410 berarti event memang sudah tidak ada.
    return res.ok || res.status === 404 || res.status === 410 ? null : res;
  };

  let failure = eventId ? await deleteEvent(eventId) : null;

  if (taskId && (!eventId || failure)) {
    const query = new URLSearchParams({
      privateExtendedProperty: `nabatu_task_id=${taskId}`,
    });
    const res = await calendarFetch(`?${query}`);
    if (res.ok) {
      const { items = [] } = (await readJson(res)) as { items?: { id: string }[] };
      // Format eventId lama (400) diabaikan; eventId yang ikut ditemukan dicoba sekali lagi.
      if (failure?.status === 400 || items.some(item => item.id === eventId)) {
        failure = null;
      }
      for (const item of items) failure = (await deleteEvent(item.id)) ?? failure;
    } else {
      failure ??= res;
    }
  }

  if (failure) {
    const data = await readJson(failure);
    console.error(`[Google Calendar] DELETE gagal, HTTP ${failure.status}:`, data);
    return errorResponse(formatGoogleError(data, failure.status), failure.status);
  }

  markGoogleSynced(await cookies());
  return NextResponse.json({ success: true, mode: "live" });
});
