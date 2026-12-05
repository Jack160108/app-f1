import { z } from "zod";

export const liveSessionStatusSchema = z.enum([
  "not_started",
  "in_progress",
  "completed",
  "cancelled",
]);

export type LiveSessionStatus = z.infer<typeof liveSessionStatusSchema>;

export const liveSessionSchema = z.object({
  sessionKey: z.number().int(),
  meetingKey: z.number().int(),
  meetingName: z.string().min(1),
  sessionName: z.string().min(1),
  sessionType: z.string().min(1),
  dateStart: z.string().min(1),
  dateEnd: z.string().min(1),
  year: z.number().int().min(1950),
  status: liveSessionStatusSchema,
  action: z.string().optional(),
  isLive: z.boolean(),
  circuitShortName: z.string().nullable().default(null),
});

export type LiveSession = z.infer<typeof liveSessionSchema>;
