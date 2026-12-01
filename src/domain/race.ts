import { z } from "zod";

import { circuitSchema } from "./circuit";
import { isoDateSchema } from "./common";

export const raceSchema = z.object({
  season: z.number().int().min(1950),
  round: z.number().int().positive(),
  name: z.string().min(1),
  circuit: circuitSchema,
  date: isoDateSchema,
  time: z.string().min(1).nullable().optional(),
});

export type Race = z.infer<typeof raceSchema>;
