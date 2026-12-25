import { sessionAuth } from "@/lib/google/sheets-session";
import { syncSchema } from "@/features/task-sources/schemas";
import { handleRequest } from "@/features/task-sources/services/route-handler";
import { syncSource } from "@/features/task-sources/services/sync-source";

export const maxDuration = 60;

export const POST = handleRequest(
  syncSchema,
  ({ sourceId, confirmMissing }, { supabase, userId }) =>
    syncSource({ supabase, userId, auth: sessionAuth }, sourceId, confirmMissing)
);
