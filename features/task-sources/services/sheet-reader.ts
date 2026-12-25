import {
  getSheetValues,
  getSpreadsheet,
  SheetsError,
  type SheetsAuth,
  type Spreadsheet,
  type Worksheet,
} from "@/lib/google/sheets-client";
import { findColumns } from "../columns";
import { normalizeRows, type NormalizedSheet } from "../normalize-rows";
import type { CellValue } from "../parse-values";
import type { InspectResult, SourceConfig } from "../types";

const INSPECT_ROWS = 30;

/** Struktur sheet tidak lagi cocok dengan pengaturan sumber. */
export class MappingError extends Error {}

function findSheet(spreadsheet: Spreadsheet, sheetId: number): Worksheet {
  const sheet = spreadsheet.sheets.find(item => item.sheetId === sheetId);
  if (!sheet) throw new MappingError("Worksheet ini sudah tidak ada di spreadsheet.");
  return sheet;
}

export async function inspectSpreadsheet(
  auth: SheetsAuth,
  spreadsheetId: string,
  sheetId: number | null
): Promise<InspectResult> {
  const spreadsheet = await getSpreadsheet(auth, spreadsheetId);
  const sheet =
    spreadsheet.sheets.find(item => item.sheetId === sheetId) ?? spreadsheet.sheets[0];
  if (!sheet) {
    throw new SheetsError(
      "unsupported",
      "Spreadsheet ini tidak punya worksheet berisi tabel."
    );
  }

  return {
    spreadsheetId,
    title: spreadsheet.title,
    sheets: spreadsheet.sheets.map(({ sheetId, title }) => ({ sheetId, title })),
    sheetId: sheet.sheetId,
    rows: await getSheetValues<string>(auth, spreadsheetId, sheet, {
      limit: INSPECT_ROWS,
      formatted: true,
    }),
  };
}

export async function readTasksFromSheet(
  auth: SheetsAuth,
  spreadsheetId: string,
  sheetId: number,
  config: SourceConfig
): Promise<NormalizedSheet & { sheetTitle: string }> {
  const spreadsheet = await getSpreadsheet(auth, spreadsheetId);
  const sheet = findSheet(spreadsheet, sheetId);
  const values = await getSheetValues<CellValue>(auth, spreadsheetId, sheet);

  const { indexes, missing } = findColumns(
    values[config.headerRow - 1] ?? [],
    config.columns
  );
  if (missing.length > 0) {
    throw new MappingError(
      `Kolom ${missing.map(name => `"${name}"`).join(", ")} tidak ditemukan di baris ${config.headerRow}. Pilih ulang kolomnya.`
    );
  }

  return {
    ...normalizeRows(values, config, indexes, {
      timeZone: spreadsheet.timeZone,
      now: new Date(),
    }),
    sheetTitle: sheet.title,
  };
}
