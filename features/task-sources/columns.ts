import { cellText, type CellValue } from "./parse-values.ts";
import type { ColumnRef, SourceConfig, SourceField } from "./types";

/** Kolom boleh bergeser selama namanya sama. Nama ganda dibedakan lewat posisi. */
export function findColumn(headers: CellValue[], ref: ColumnRef): number | null {
  const name = cellText(ref.name).toLowerCase();
  const matches = headers.flatMap((header, index) =>
    cellText(header).toLowerCase() === name ? [index] : []
  );
  if (matches.includes(ref.index)) return ref.index;
  return matches.length === 1 ? matches[0] : null;
}

export function findColumns(
  headers: CellValue[],
  columns: SourceConfig["columns"]
): { indexes: Partial<Record<SourceField, number>>; missing: string[] } {
  const indexes: Partial<Record<SourceField, number>> = {};
  const missing: string[] = [];

  for (const [field, ref] of Object.entries(columns) as [SourceField, ColumnRef][]) {
    if (!ref) continue;
    const index = findColumn(headers, ref);
    if (index === null) missing.push(ref.name);
    else indexes[field] = index;
  }
  return { indexes, missing };
}
