import { sessionAuth } from "@/lib/google/sheets-session";
import { inspectSchema } from "@/features/task-sources/schemas";
import { handleRequest } from "@/features/task-sources/services/route-handler";
import { inspectSpreadsheet } from "@/features/task-sources/services/sheet-reader";

export const POST = handleRequest(inspectSchema, ({ spreadsheetId, sheetId }) =>
  inspectSpreadsheet(sessionAuth, spreadsheetId, sheetId)
);
