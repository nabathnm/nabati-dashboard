import assert from "node:assert/strict";
import { test } from "node:test";
import { findColumn, findColumns } from "./columns.ts";
import { normalizeRows } from "./normalize-rows.ts";
import { parseDueDate, parseStatus, type CellValue } from "./parse-values.ts";
import { planSync, type ExistingTask } from "./plan-sync.ts";
import { columnLetter, parseSheetUrl } from "./sheet-url.ts";
import type { SourceConfig } from "./types.ts";

const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";
const NOW = new Date("2026-12-25T03:00:00Z");
const TZ = "Asia/Jakarta";

const due = (value: CellValue, options = {}) =>
  parseDueDate(value, { dateOrder: "DMY", timeZone: TZ, now: NOW, ...options });

const CONFIG: SourceConfig = {
  headerRow: 1,
  columns: {
    title: { index: 0, name: "Nama Tugas" },
    due: { index: 1, name: "Deadline" },
    status: { index: 2, name: "Status" },
    assignee: { index: 3, name: "PIC" },
  },
  dateOrder: "DMY",
  statusMap: {},
  onlyAssignee: null,
};
const HEADER = ["Nama Tugas", "Deadline", "Status", "PIC"];

function normalize(rows: CellValue[][], config: Partial<SourceConfig> = {}, now = NOW) {
  const merged = { ...CONFIG, ...config };
  const { indexes } = findColumns(HEADER, merged.columns);
  return normalizeRows([HEADER, ...rows], merged, indexes, { timeZone: TZ, now });
}

/** Meniru isi database setelah sinkron. */
function save(rows: CellValue[][], config?: Partial<SourceConfig>): ExistingTask[] {
  return planSync(normalize(rows, config).rows, [], [], NOW).inserts.map((task, i) => ({
    ...task,
    id: `t${i}`,
  }));
}

test("URL Google Sheets", () => {
  const url = `https://docs.google.com/spreadsheets/d/${ID}/edit`;
  assert.deepEqual(parseSheetUrl(`${url}?gid=12#gid=12`), {
    spreadsheetId: ID,
    sheetId: 12,
  });
  assert.equal(parseSheetUrl(url)?.sheetId, null);
  assert.equal(parseSheetUrl(ID)?.spreadsheetId, ID);
  assert.equal(
    parseSheetUrl(`docs.google.com/spreadsheets/u/1/d/${ID}/edit`)?.spreadsheetId,
    ID
  );
  for (const bad of [
    "",
    "halo",
    `https://evil.example/spreadsheets/d/${ID}`,
    `https://docs.google.com.evil.example/spreadsheets/d/${ID}`,
    `https://docs.google.com/document/d/${ID}/edit`,
    "https://docs.google.com/spreadsheets/d/e/2PACX-abc/pubhtml",
  ]) {
    assert.equal(parseSheetUrl(bad), null, bad);
  }
});

test("huruf kolom", () => {
  assert.deepEqual([0, 25, 26, 51, 701, 702].map(columnLetter), [
    "A",
    "Z",
    "AA",
    "AZ",
    "ZZ",
    "AAA",
  ]);
});

test("tanggal dengan tahun", () => {
  const expected = "2026-01-20T16:59:59.000Z";
  for (const value of [
    46042,
    "2026-01-20",
    "20/01/2026",
    "20-1-26",
    "20.01.2026",
    "20 Januari 2026",
    "Selasa, 20 Jan 2026",
    "20-Jan-2026",
    "January 20, 2026",
    "20th January 2026",
  ]) {
    assert.deepEqual(
      due(value),
      { iso: expected, yearGuessed: false, valid: true },
      `${value}`
    );
  }
  assert.equal(due("01/20/2026", { dateOrder: "MDY" }).iso, expected);
});

test("tanggal dengan jam memakai zona waktu", () => {
  assert.equal(due("20 Jan 2026 23:59").iso, "2026-01-20T16:59:00.000Z");
  assert.equal(due("20 Januari 2026, pukul 09.30 WIB").iso, "2026-01-20T02:30:00.000Z");
  assert.equal(due("20 Januari 2026 09.30 WITA").iso, "2026-01-20T01:30:00.000Z");
  assert.equal(due("Jan 20, 2026 5:00 pm").iso, "2026-01-20T10:00:00.000Z");
  assert.equal(due("2026-01-20T08:00").iso, "2026-01-20T01:00:00.000Z");
  assert.equal(due(46042.5).iso, "2026-01-20T05:00:00.000Z");
  assert.equal(
    due(46042.5, { timeZone: "America/New_York" }).iso,
    "2026-01-20T17:00:00.000Z"
  );
});

test("tahun ditebak yang paling dekat", () => {
  assert.deepEqual(due("20 Januari"), {
    iso: "2027-01-20T16:59:59.000Z",
    yearGuessed: true,
    valid: true,
  });
  assert.equal(due("20/11").iso, "2026-11-20T16:59:59.000Z");
});

test("tanggal kosong dan tidak sah", () => {
  for (const value of ["", "-", null, undefined, "  "]) {
    assert.deepEqual(due(value), { iso: null, yearGuessed: false, valid: true });
  }
  for (const value of ["TBA", "31/02/2026", "20/13/2026", 12, "minggu depan", "3 buah"]) {
    assert.equal(due(value).valid, false, `${value}`);
  }
});

test("status", () => {
  const progress = (value: CellValue) => parseStatus(value, {}).progress;
  for (const value of [
    "Done",
    "SELESAI",
    "✅ Selesai",
    "✔",
    true,
    "100%",
    1,
    "Completed.",
  ]) {
    assert.equal(progress(value), 100, `${value}`);
  }
  for (const value of ["In Progress", "ongoing", "🟡 On-Progress", "Sedang dikerjakan"]) {
    assert.equal(progress(value), 50, `${value}`);
  }
  for (const value of ["", "Belum Selesai", "to-do", false, null, 0, "❌ Belum"]) {
    assert.deepEqual(parseStatus(value, {}), { progress: 0, known: true }, `${value}`);
  }
  assert.equal(progress(0.75), 75);
  assert.equal(progress("40%"), 40);
  assert.deepEqual(parseStatus("Menunggu klien", {}), { progress: 0, known: false });
  assert.equal(
    parseStatus("Menunggu Klien", { "menunggu klien": "in_progress" }).progress,
    50
  );
  assert.equal(parseStatus("Done", { done: "todo" }).progress, 0);
});

test("kolom dicari lewat nama", () => {
  assert.equal(findColumn(["A", "Tugas", "B"], { index: 0, name: "tugas" }), 1);
  assert.equal(findColumn(["A", "B"], { index: 0, name: "Tugas" }), null);
  assert.equal(findColumn(["X", "Tgl", "Tgl"], { index: 2, name: "Tgl" }), 2);
  assert.equal(findColumn(["Tgl", "X", "Tgl"], { index: 1, name: "Tgl" }), null);
  assert.deepEqual(findColumns(["Nama Tugas"], CONFIG.columns).missing, [
    "Deadline",
    "Status",
    "PIC",
  ]);
});

test("baris dinormalisasi", () => {
  const sheet = normalize([
    ["Laporan", 46042, "Selesai", "Ana"],
    [],
    ["", "", false, ""],
    ["", "20/01/2026", "", ""],
    ["Desain", "besok lusa", "Nunggu", "Budi, Ana"],
    ["laporan ", "", "", "Budi"],
  ]);
  assert.deepEqual(
    sheet.rows.map(row => [row.data.row, row.data.title, row.data.progress]),
    [
      [2, "Laporan", 100],
      [6, "Desain", 0],
      [7, "laporan", 0],
    ]
  );
  assert.equal(sheet.skippedWithoutTitle, 1);
  assert.deepEqual(sheet.unknownStatuses, ["Nunggu"]);
  assert.deepEqual(sheet.invalidDates, [{ row: 6, value: "besok lusa" }]);
  assert.equal(sheet.duplicates, 1);
  assert.equal(new Set(sheet.rows.map(row => row.externalId)).size, 3);
});

test("hanya penanggung jawab tertentu", () => {
  const sheet = normalize(
    [
      ["A", "", "", "Ana"],
      ["B", "", "", "Budi, ANA"],
      ["C", "", "", "Citra"],
    ],
    { onlyAssignee: "ana" }
  );
  assert.deepEqual(
    sheet.rows.map(row => row.data.title),
    ["A", "B"]
  );
  assert.equal(sheet.skippedOtherAssignee, 1);
});

test("sinkron berulang tidak mengubah apa pun, walau urutan disortir", () => {
  const rows = [
    ["A", "20 Januari", "Done"],
    ["B", 46042, ""],
  ];
  const plan = planSync(normalize(rows).rows, save(rows), [], NOW);
  assert.deepEqual(
    [plan.inserts.length, plan.updates.length, plan.missing.length],
    [0, 0, 0]
  );

  const sorted = planSync(normalize([...rows].reverse()).rows, save(rows), [], NOW);
  assert.equal(sorted.inserts.length + sorted.missing.length, 0);
});

test("tebakan tahun tidak bergeser seiring waktu", () => {
  const rows = [["A", "20 Januari", ""]];
  const later = new Date("2027-11-01T00:00:00Z");
  const plan = planSync(normalize(rows, {}, later).rows, save(rows), [], later);
  assert.equal(plan.updates.length, 0);
});

test("perubahan di dashboard bertahan sampai sheet berubah", () => {
  const [task] = save([["A", "", "Belum"]]);
  const completed = { ...task, progress: 100, is_completed: true };

  const titleSame = planSync(
    normalize([["A", 46042, "Belum"]]).rows,
    [completed],
    [],
    NOW
  );
  assert.equal(titleSame.updates[0].is_completed, true);
  assert.equal(titleSame.updates[0].due_date, "2026-01-20T16:59:59.000Z");

  const changed = planSync(normalize([["A", "", "Ongoing"]]).rows, [completed], [], NOW);
  assert.deepEqual(
    [changed.updates[0].progress, changed.updates[0].is_completed],
    [50, false]
  );
});

test("baris hilang ditandai lalu pulih", () => {
  const rows = ["A", "B", "C"].map(title => [title, "", ""]);
  const existing = save(rows);
  const plan = planSync(normalize(rows.slice(0, 2)).rows, existing, [], NOW);
  assert.deepEqual(
    plan.missing.map(task => [task.title, task.source_missing_at]),
    [["C", NOW.toISOString()]]
  );
  assert.equal(plan.suspicious, false);

  const gone = [...existing.slice(0, 2), ...plan.missing];
  assert.equal(
    planSync(normalize(rows.slice(0, 2)).rows, gone, [], NOW).missing.length,
    0
  );
  assert.equal(
    planSync(normalize(rows).rows, gone, [], NOW).updates[0].source_missing_at,
    null
  );
});

test("hilang massal dicurigai", () => {
  const rows = ["A", "B", "C", "D", "E"].map(title => [title, "", ""]);
  assert.equal(planSync([], save(rows), [], NOW).suspicious, true);
  assert.equal(
    planSync(normalize(rows.slice(0, 3)).rows, save(rows), [], NOW).suspicious,
    false
  );
});

test("tugas yang dihapus pengguna tidak diimpor lagi", () => {
  const { rows } = normalize([["A", "", ""]]);
  assert.equal(planSync(rows, [], [rows[0].externalId], NOW).inserts.length, 0);
});

test("mengganti kolom pembeda tidak menggandakan tugas", () => {
  const rows = [
    ["A", "", "", "x1"],
    ["B", "", "", "x2"],
  ];
  const withId = { columns: { ...CONFIG.columns, id: { index: 3, name: "PIC" } } };
  const plan = planSync(normalize(rows, withId).rows, save(rows), [], NOW);
  assert.deepEqual(
    [plan.inserts.length, plan.updates.length, plan.missing.length],
    [0, 2, 0]
  );
});
