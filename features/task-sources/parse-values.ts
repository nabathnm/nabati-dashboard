import type { DateOrder, StatusValue } from "./types";

export type CellValue = string | number | boolean | null | undefined;

const PROGRESS: Record<StatusValue, number> = { todo: 0, in_progress: 50, done: 100 };

const STATUS_WORDS: Record<StatusValue, string[]> = {
  todo: [
    "to do",
    "todo",
    "not started",
    "open",
    "pending",
    "backlog",
    "planned",
    "belum",
    "belum selesai",
    "belum dikerjakan",
    "belum mulai",
    "belum dimulai",
    "tidak",
  ],
  in_progress: [
    "in progress",
    "on progress",
    "ongoing",
    "on going",
    "progress",
    "wip",
    "doing",
    "in review",
    "review",
    "started",
    "berjalan",
    "sedang berjalan",
    "sedang dikerjakan",
    "dikerjakan",
    "proses",
    "dalam proses",
    "diproses",
    "revisi",
  ],
  done: [
    "done",
    "complete",
    "completed",
    "finished",
    "finish",
    "closed",
    "submitted",
    "selesai",
    "sudah",
    "sudah selesai",
    "sudah dikerjakan",
    "beres",
    "terkumpul",
    "dikumpulkan",
    "sudah dikumpulkan",
    "ya",
  ],
};

const STATUS_LOOKUP = new Map(
  (Object.entries(STATUS_WORDS) as [StatusValue, string[]][]).flatMap(([status, words]) =>
    words.map(word => [word, status] as const)
  )
);

export function cellText(value: CellValue): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

/** Bentuk seragam untuk membandingkan teks: huruf kecil, tanpa simbol, spasi tunggal. */
export function normalizeText(value: CellValue): string {
  return cellText(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}%]+/gu, " ")
    .trim();
}

export function parseStatus(
  value: CellValue,
  statusMap: Record<string, StatusValue>
): { progress: number; known: boolean } {
  if (typeof value === "boolean") return { progress: value ? 100 : 0, known: true };

  const text = cellText(value);
  const custom = statusMap[normalizeText(text) || text];
  if (custom) return { progress: PROGRESS[custom], known: true };

  // Sel berformat persen datang sebagai pecahan: 50% menjadi 0.5.
  const percentText = text.match(/^(\d{1,3}(?:[.,]\d+)?)\s*%$/)?.[1];
  const number = percentText
    ? Number(percentText.replace(",", "."))
    : typeof value === "number"
      ? value <= 1
        ? value * 100
        : value
      : NaN;
  if (number >= 0 && number <= 100) return { progress: Math.round(number), known: true };

  if (/[✅✔☑]/u.test(text)) return { progress: 100, known: true };
  const word = normalizeText(text);
  if (!word) return { progress: 0, known: true };

  const status = STATUS_LOOKUP.get(word);
  return { progress: status ? PROGRESS[status] : 0, known: Boolean(status) };
}

const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  peb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  mei: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  agu: 8,
  ags: 8,
  agt: 8,
  sep: 9,
  oct: 10,
  okt: 10,
  nov: 11,
  nop: 11,
  dec: 12,
  des: 12,
};
const MONTH_NAME =
  /^(jan(uari|uary)?|[fp]eb(ruari|ruary)?|mar(et|ch)?|apr(il)?|mei|may|jun[ie]?|jul[iy]?|agu(stus)?|ags|agt|aug(ust)?|sept?(ember)?|o[kc]t(ober)?|no[vp](ember)?|de[sc](ember)?)$/;
const WEEKDAYS =
  /\b(senin|selasa|rabu|kamis|jum'?at|sabtu|minggu|ahad|(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?)\b/g;
const ZONES: Record<string, string> = {
  wib: "Asia/Jakarta",
  wita: "Asia/Makassar",
  wit: "Asia/Jayapura",
};
const DAY_MS = 86_400_000;
/** Tanpa jam dianggap akhir hari WIB, sama dengan tenggat tugas biasa. */
const APP_TIME_ZONE = "Asia/Jakarta";

interface DateParts {
  year: number | null;
  month: number;
  day: number;
}

export interface DueDate {
  iso: string | null;
  yearGuessed: boolean;
  valid: boolean;
}

const NO_DATE: DueDate = { iso: null, yearGuessed: false, valid: true };
const INVALID_DATE: DueDate = { iso: null, yearGuessed: false, valid: false };

/** Selisih zona waktu terhadap UTC dalam milidetik pada saat tertentu. */
function getOffset(utcMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(utcMs)
      .map(part => [part.type, Number(part.value)])
  );
  const { year, month, day, hour, minute, second } = parts;
  return Date.UTC(year, month - 1, day, hour, minute, second) - utcMs;
}

function toIso(
  { year, month, day }: DateParts & { year: number },
  minutes: number | null,
  timeZone: string
): string {
  const local =
    minutes === null
      ? Date.UTC(year, month - 1, day, 23, 59, 59)
      : Date.UTC(year, month - 1, day, 0, minutes);
  const zone = minutes === null ? APP_TIME_ZONE : timeZone;
  return new Date(local - getOffset(local, zone)).toISOString();
}

function isRealDate({ year, month, day }: DateParts): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year ?? 2024, month, 0)).getUTCDate();
}

function fullYear(text: string | undefined): number | null {
  if (!text) return null;
  return text.length === 2 ? 2000 + Number(text) : Number(text);
}

function matchDate(
  text: string,
  dateOrder: DateOrder
): { parts: DateParts; rest: string } | null {
  const cut = (match: RegExpMatchArray) => text.replace(match[0], " ");

  const iso = text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/);
  if (iso) {
    return {
      parts: { year: +iso[1], month: +iso[2], day: +iso[3] },
      rest: cut(iso).replace(/^\s*t/, " "),
    };
  }

  const numeric =
    text.match(/\b(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})\b/) ??
    text.match(/\b(\d{1,2})([-/])(\d{1,2})\b/);
  if (numeric) {
    const [first, second] = [+numeric[1], +numeric[3]];
    const [day, month] = dateOrder === "DMY" ? [first, second] : [second, first];
    return { parts: { year: fullYear(numeric[4]), month, day }, rest: cut(numeric) };
  }

  const named =
    text.match(
      /\b(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})\b\.?(?:[\s,-]+(\d{4})\b)?/
    ) ??
    text.match(
      /\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?!:)(?:[\s,]+(\d{4})\b)?/
    );
  if (!named) return null;

  const [day, name] = /^\d/.test(named[1]) ? [named[1], named[2]] : [named[2], named[1]];
  if (!MONTH_NAME.test(name)) return null;
  return {
    parts: { year: fullYear(named[3]), month: MONTHS[name.slice(0, 3)], day: +day },
    rest: cut(named),
  };
}

/** Tahun yang membuat tanggal paling dekat dengan hari ini. */
function guessYear({ month, day }: DateParts, now: Date): number {
  const current = now.getUTCFullYear();
  const distance = (year: number) =>
    Math.abs(Date.UTC(year, month - 1, day) - now.getTime());
  return [current - 1, current, current + 1]
    .filter(year => isRealDate({ year, month, day }))
    .reduce((best, year) => (distance(year) < distance(best) ? year : best), current);
}

export function parseDueDate(
  value: CellValue,
  { dateOrder, timeZone, now }: { dateOrder: DateOrder; timeZone: string; now: Date }
): DueDate {
  if (typeof value === "number") {
    // Google Sheets menghitung hari sejak 30 Desember 1899; pecahannya adalah jam.
    if (value < 30_000 || value > 80_000) return INVALID_DATE;
    const date = new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * DAY_MS);
    const minutes = Math.round((value % 1) * 1440);
    const parts = {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };
    return {
      iso: toIso(parts, minutes || null, timeZone),
      yearGuessed: false,
      valid: true,
    };
  }

  const text = cellText(value).toLowerCase();
  if (!/[\p{L}\p{N}]/u.test(text)) return NO_DATE;

  const match = matchDate(text.replace(WEEKDAYS, " "), dateOrder);
  if (!match || !isRealDate(match.parts)) return INVALID_DATE;

  const time = match.rest.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?::\d{2})?\s*(am|pm)?/);
  let minutes: number | null = null;
  if (time) {
    const hour = time[3] ? (+time[1] % 12) + (time[3] === "pm" ? 12 : 0) : +time[1];
    minutes = hour * 60 + +time[2];
  }
  const zone = ZONES[match.rest.match(/\b(wib|wita|wit)\b/)?.[1] ?? ""] ?? timeZone;
  const year = match.parts.year ?? guessYear(match.parts, now);
  if (!isRealDate({ ...match.parts, year })) return INVALID_DATE;

  return {
    iso: toIso({ ...match.parts, year }, minutes, zone),
    yearGuessed: match.parts.year === null,
    valid: true,
  };
}
