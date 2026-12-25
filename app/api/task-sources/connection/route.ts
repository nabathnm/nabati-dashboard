import { handleRequest } from "@/features/task-sources/services/route-handler";
import { deleteSchedule } from "@/features/task-sources/services/schedule";
import { clearSheetsSession, getSheetsConnection } from "@/lib/google/sheets-session";

export const GET = handleRequest(null, getSheetsConnection);

export const DELETE = handleRequest(null, async (_, { userId }) => {
  // Memutuskan berarti Nabatu tidak lagi memegang izin apa pun, termasuk untuk jadwal.
  await deleteSchedule(userId);
  await clearSheetsSession();
  return { connected: false, email: null };
});
