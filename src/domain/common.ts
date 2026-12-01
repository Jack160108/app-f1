import { z } from "zod";

export const idSchema = z.string().min(1);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected an ISO date (YYYY-MM-DD)");

export const pointsSchema = z.number().finite().nonnegative();

export const timingSchema = z.object({
  time: z.string().min(1),
  millis: z.number().int().nonnegative().nullable().optional(),
});

export type Timing = z.infer<typeof timingSchema>;
