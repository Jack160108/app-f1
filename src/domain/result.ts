import { z } from "zod";

import { constructorSchema } from "./constructor";
import { pointsSchema, timingSchema } from "./common";
import { driverSchema } from "./driver";

export const fastestLapSchema = z.object({
  rank: z.number().int().positive().nullable(),
  lap: z.number().int().positive().nullable(),
  time: timingSchema.nullable(),
});

export type FastestLap = z.infer<typeof fastestLapSchema>;

export const raceResultSchema = z.object({
  position: z.number().int().positive().nullable(),
  positionText: z.string().min(1),
  driver: driverSchema,
  constructor: constructorSchema,
  grid: z.number().int().nonnegative().nullable(),
  laps: z.number().int().nonnegative().nullable(),
  status: z.string().min(1),
  points: pointsSchema,
  time: timingSchema.nullable(),
  fastestLap: fastestLapSchema.nullable(),
});

export type RaceResult = z.infer<typeof raceResultSchema>;

export const sprintResultSchema = raceResultSchema;

export type SprintResult = z.infer<typeof sprintResultSchema>;

export const qualifyingResultSchema = z.object({
  position: z.number().int().positive(),
  driver: driverSchema,
  constructor: constructorSchema,
  q1: z.string().min(1).nullable(),
  q2: z.string().min(1).nullable(),
  q3: z.string().min(1).nullable(),
});

export type QualifyingResult = z.infer<typeof qualifyingResultSchema>;
