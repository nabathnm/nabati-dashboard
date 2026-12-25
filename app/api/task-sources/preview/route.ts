import { sessionAuth } from "@/lib/google/sheets-session";
import { previewSchema } from "@/features/task-sources/schemas";
import { handleRequest } from "@/features/task-sources/services/route-handler";
import { readTasksFromSheet } from "@/features/task-sources/services/sheet-reader";
import type { PreviewResult } from "@/features/task-sources/types";

const PREVIEW_TASKS = 8;
const PREVIEW_ISSUES = 20;

export const POST = handleRequest(
  previewSchema,
  async ({ spreadsheetId, sheetId, config }): Promise<PreviewResult> => {
    const sheet = await readTasksFromSheet(sessionAuth, spreadsheetId, sheetId, config);
    return {
      tasks: sheet.rows.slice(0, PREVIEW_TASKS).map(row => row.data),
      total: sheet.rows.length,
      skippedWithoutTitle: sheet.skippedWithoutTitle,
      skippedOtherAssignee: sheet.skippedOtherAssignee,
      unknownStatuses: sheet.unknownStatuses.slice(0, PREVIEW_ISSUES),
      invalidDates: sheet.invalidDates.slice(0, PREVIEW_ISSUES),
      guessedYears: sheet.guessedYears,
      duplicates: sheet.duplicates,
    };
  }
);
