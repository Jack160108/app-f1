import { z } from "zod";

import { idSchema, isoDateSchema } from "./common";

export const liveSessionSchema = z.object({
  sessionKey: z.number(),
  meetingKey: z.number(),
  sessionName: z.string(),
  sessionType: z.string(),
  year: z.number(),
  status: z.enum(["not_started", "in_progress", "completed", "cancelled"]),
  action: z.string().optional(),
});

export type LiveSession = z.infer<typeof liveSessionSchema>;