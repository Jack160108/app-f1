import { z } from "zod";

import { constructorSchema } from "./constructor";
import { pointsSchema, timingSchema } from "./common";
import { driverSchema } from "./driver";
import { raceSchema } from "./race";

export const fastestLapSchema = z.object({
  rank: z.number().int().positive().nullable(),
  lap: z.number().int().positive().nullable(),
  time: timingSchema.nullable(),
  averageSpeed: z.number().finite().nonnegative().nullable().optional(),
});

export type FastestLap = z.infer<typeof fastestLapSchema>;

export const raceResultSchema = z.object({
  number: z.number().int().positive().nullable().optional(),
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

export const driverSeasonResultSchema = z.object({
  race: raceSchema,
  result: raceResultSchema,
});

export type DriverSeasonResult = z.infer<typeof driverSeasonResultSchema>;

export const constructorSeasonResultSchema = z.object({
  race: raceSchema,
  results: z.array(raceResultSchema),
});

export type ConstructorSeasonResult = z.infer<
  typeof constructorSeasonResultSchema
>;

export const qualifyingResultSchema = z.object({
  number: z.number().int().positive().nullable().optional(),
  position: z.number().int().positive(),
  driver: driverSchema,
  constructor: constructorSchema,
  q1: z.string().min(1).nullable(),
  q2: z.string().min(1).nullable(),
  q3: z.string().min(1).nullable(),
});

export type QualifyingResult = z.infer<typeof qualifyingResultSchema>;

export const driverSeasonQualifyingSchema = z.object({
  race: raceSchema,
  result: qualifyingResultSchema,
});

export type DriverSeasonQualifying = z.infer<
  typeof driverSeasonQualifyingSchema
>;
