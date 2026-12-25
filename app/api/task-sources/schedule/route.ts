import { scheduleSchema } from "@/features/task-sources/schemas";
import { handleRequest } from "@/features/task-sources/services/route-handler";
import {
  deleteSchedule,
  getSchedule,
  saveSchedule,
} from "@/features/task-sources/services/schedule";

export const GET = handleRequest(null, (_, { userId }) => getSchedule(userId));

export const POST = handleRequest(scheduleSchema, (input, { userId }) =>
  saveSchedule(userId, input)
);

export const DELETE = handleRequest(null, async (_, { userId }) => {
  await deleteSchedule(userId);
  return getSchedule(userId);
});
