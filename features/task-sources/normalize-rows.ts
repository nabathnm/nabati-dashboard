import { createHash } from "node:crypto";
import {
  cellText,
  normalizeText,
  parseDueDate,
  parseStatus,
  type CellValue,
} from "./parse-values.ts";
import type { PreviewResult, SourceConfig, SourceData, SourceField } from "./types";

export interface NormalizedRow {
  externalId: string;
  data: SourceData;
  yearGuessed: boolean;
}

export interface NormalizedSheet extends Omit<PreviewResult, "tasks" | "total"> {
  rows: NormalizedRow[];
}

function hash(parts: string[]): string {
  return createHash("sha256").update(parts.join("\u0000")).digest("hex").slice(0, 32);
}

const orNull = (text: string, max: number) => text.slice(0, max) || null;

export function normalizeRows(
  values: CellValue[][],
  config: SourceConfig,
  indexes: Partial<Record<SourceField, number>>,
  { timeZone, now }: { timeZone: string; now: Date }
): NormalizedSheet {
  const result: NormalizedSheet = {
    rows: [],
    skippedWithoutTitle: 0,
    skippedOtherAssignee: 0,
    unknownStatuses: [],
    invalidDates: [],
    guessedYears: 0,
    duplicates: 0,
  };
  const seen = new Map<string, number>();
  const unknownStatuses = new Set<string>();
  const onlyAssignee = normalizeText(config.onlyAssignee);

  values.slice(config.headerRow).forEach((cells, offset) => {
    const row = config.headerRow + offset + 1;
    const cell = (field: SourceField): CellValue => {
      const index = indexes[field];
      return index === undefined ? null : cells[index];
    };

    // Checkbox kosong bernilai false dan sering terisi sampai bawah sheet.
    if (cells.every(value => value === false || !cellText(value))) return;

    const title = cellText(cell("title")).slice(0, 500);
    if (!title) {
      result.skippedWithoutTitle++;
      return;
    }

    const assignee = cellText(cell("assignee"));
    if (onlyAssignee && !normalizeText(assignee).includes(onlyAssignee)) {
      result.skippedOtherAssignee++;
      return;
    }

    const dueCell = cell("due");
    const due = parseDueDate(dueCell, { dateOrder: config.dateOrder, timeZone, now });
    if (!due.valid) result.invalidDates.push({ row, value: cellText(dueCell) });
    if (due.yearGuessed) result.guessedYears++;

    const statusCell = cell("status");
    const status =
      indexes.status === undefined ? null : parseStatus(statusCell, config.statusMap);
    if (status && !status.known) unknownStatuses.add(cellText(statusCell));

    const group = cellText(cell("group"));
    const id = cellText(cell("id"));
    const key = id
      ? hash(["id", id])
      : hash(["title", normalizeText(title) || title, normalizeText(group)]);
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count > 1) result.duplicates++;

    result.rows.push({
      externalId: count > 1 ? `${key}#${count}` : key,
      yearGuessed: due.yearGuessed,
      data: {
        row,
        title,
        description: orNull(cellText(cell("description")), 5000),
        due: due.iso,
        dueRaw: orNull(cellText(dueCell), 200),
        progress: status?.progress ?? null,
        status: orNull(cellText(statusCell), 100),
        assignee: orNull(assignee, 200),
        group: orNull(group, 200),
      },
    });
  });

  result.unknownStatuses = [...unknownStatuses];
  return result;
}
