import { z } from "zod";

import { idSchema } from "./common";

export const lapTimeEntrySchema = z.object({
  lap: z.number().int().positive(),
  driverId: idSchema,
  position: z.number().int().positive().nullable(),
  time: z.string().min(1),
});

export type LapTimeEntry = z.infer<typeof lapTimeEntrySchema>;

export const pitStopSchema = z.object({
  driverId: idSchema,
  lap: z.number().int().positive(),
  stopNumber: z.number().int().positive().nullable(),
  time: z.string().min(1).nullable(),
  durationSeconds: z.number().finite().nonnegative().nullable(),
});

export type PitStop = z.infer<typeof pitStopSchema>;
