import { TokenUnavailableError } from "./auth";

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 20_000;
export const MAX_ROWS = 5000;
const MAX_COLUMNS = 52;

export type SheetsErrorCode =
  | "not_connected"
  | "no_access"
  | "not_found"
  | "unsupported"
  | "too_large"
  | "unavailable";

export class SheetsError extends Error {
  constructor(
    public readonly code: SheetsErrorCode,
    message: string
  ) {
    super(message);
    this.name = "SheetsError";
  }
}

/** Sumber izin Google: cookie browser atau izin yang tersimpan untuk jadwal. */
export interface SheetsAuth {
  /** null berarti pengguna harus menghubungkan ulang. */
  getAccessToken(forceRefresh?: boolean): Promise<string | null>;
  onRevoked(): Promise<void>;
}

export interface Worksheet {
  sheetId: number;
  title: string;
  rowCount: number;
  columnCount: number;
}

export interface Spreadsheet {
  title: string;
  timeZone: string;
  sheets: Worksheet[];
}

const notConnected = () =>
  new SheetsError(
    "not_connected",
    "Google Sheets belum terhubung atau izinnya sudah habis. Hubungkan lagi."
  );

function toSheetsError(status: number, message: string): SheetsError {
  if (status === 403 && /has not been used|is disabled/i.test(message)) {
    return new SheetsError(
      "unavailable",
      "Google Sheets API belum diaktifkan. Aktifkan di Google Cloud Console, lalu coba lagi."
    );
  }
  if (status === 403) {
    return new SheetsError(
      "no_access",
      "Akun Google yang terhubung tidak punya akses ke spreadsheet ini."
    );
  }
  if (status === 404) {
    return new SheetsError(
      "not_found",
      "Spreadsheet tidak ditemukan. Periksa lagi URL-nya."
    );
  }
  if (status === 400 && /not supported for this document/i.test(message)) {
    return new SheetsError(
      "unsupported",
      "Berkas ini masih berformat Excel. Di Google Sheets, pilih File > Simpan sebagai Google Spreadsheet, lalu pakai URL yang baru."
    );
  }
  return new SheetsError(
    "unavailable",
    "Google Sheets sedang bermasalah. Coba lagi nanti."
  );
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function getToken(auth: SheetsAuth, forceRefresh = false): Promise<string | null> {
  try {
    return await auth.getAccessToken(forceRefresh);
  } catch (error) {
    if (error instanceof TokenUnavailableError) throw toSheetsError(0, "");
    throw error;
  }
}

async function sheetsFetch<T>(auth: SheetsAuth, path: string): Promise<T> {
  let token = await getToken(auth);
  if (!token) throw notConnected();
  let hasRefreshed = false;

  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${SHEETS_API}/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    }).catch(() => null);

    if (res?.ok) return res.json();

    if (res?.status === 401) {
      token = hasRefreshed ? null : await getToken(auth, true);
      if (!token) {
        await auth.onRevoked();
        throw notConnected();
      }
      hasRefreshed = true;
      continue;
    }

    const canRetry = !res || res.status === 429 || res.status >= 500;
    if (!canRetry || attempt >= MAX_ATTEMPTS) {
      const body = await res?.json().catch(() => null);
      throw toSheetsError(res?.status ?? 0, body?.error?.message ?? "");
    }
    await wait(2 ** (attempt - 1) * 1000 + Math.random() * 500);
  }
}

export async function getSpreadsheet(
  auth: SheetsAuth,
  spreadsheetId: string
): Promise<Spreadsheet> {
  const fields =
    "properties(title,timeZone),sheets(properties(sheetId,title,sheetType,gridProperties(rowCount,columnCount)))";
  const data = await sheetsFetch<{
    properties: { title: string; timeZone?: string };
    sheets?: {
      properties: {
        sheetId?: number;
        title: string;
        sheetType?: string;
        gridProperties?: { rowCount?: number; columnCount?: number };
      };
    }[];
  }>(auth, `${spreadsheetId}?fields=${encodeURIComponent(fields)}`);

  return {
    title: data.properties.title,
    timeZone: data.properties.timeZone || "Asia/Jakarta",
    sheets: (data.sheets ?? []).flatMap(({ properties: sheet }) =>
      sheet.gridProperties
        ? [
            {
              sheetId: sheet.sheetId ?? 0,
              title: sheet.title,
              rowCount: sheet.gridProperties.rowCount ?? 0,
              columnCount: sheet.gridProperties.columnCount ?? 0,
            },
          ]
        : []
    ),
  };
}

export async function getSheetValues<T>(
  auth: SheetsAuth,
  spreadsheetId: string,
  sheet: Worksheet,
  { limit = MAX_ROWS + 1, formatted = false } = {}
): Promise<T[][]> {
  const rows = Math.min(sheet.rowCount, limit);
  const columns = Math.min(sheet.columnCount, MAX_COLUMNS);
  if (rows < 1 || columns < 1) return [];

  const range = `'${sheet.title.replace(/'/g, "''")}'!R1C1:R${rows}C${columns}`;
  const query = new URLSearchParams(
    formatted
      ? { valueRenderOption: "FORMATTED_VALUE" }
      : {
          valueRenderOption: "UNFORMATTED_VALUE",
          dateTimeRenderOption: "SERIAL_NUMBER",
        }
  );
  const { values = [] } = await sheetsFetch<{ values?: T[][] }>(
    auth,
    `${spreadsheetId}/values/${encodeURIComponent(range)}?${query}`
  );
  if (values.length > MAX_ROWS) {
    throw new SheetsError(
      "too_large",
      `Worksheet ini lebih dari ${MAX_ROWS.toLocaleString("id-ID")} baris. Pindahkan tugas aktif ke worksheet yang lebih kecil.`
    );
  }
  return values;
}
