import { z } from "zod";

import { circuitSchema } from "./circuit";
import { isoDateSchema } from "./common";

export const raceSessionKindSchema = z.enum([
  "practice",
  "qualifying",
  "sprint",
  "sprintQualifying",
  "sprintShootout",
]);

export type RaceSessionKind = z.infer<typeof raceSessionKindSchema>;

export const raceSessionSchema = z.object({
  kind: raceSessionKindSchema,
  name: z.string().min(1),
  date: isoDateSchema,
  time: z.string().min(1).nullable().optional(),
});

export type RaceSession = z.infer<typeof raceSessionSchema>;

export const raceSchema = z.object({
  season: z.number().int().min(1950),
  round: z.number().int().positive(),
  name: z.string().min(1),
  circuit: circuitSchema,
  date: isoDateSchema,
  time: z.string().min(1).nullable().optional(),
  url: z.string().min(1).nullable().optional(),
  sessions: z.array(raceSessionSchema).optional(),
});

export type Race = z.infer<typeof raceSchema>;
