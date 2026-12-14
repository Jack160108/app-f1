import { z } from "zod";

import { circuitSchema } from "./circuit";
import { constructorSchema } from "./constructor";
import { driverSchema } from "./driver";
import { raceSchema } from "./race";
import { qualifyingResultSchema, raceResultSchema } from "./result";

export const circuitEditionSchema = z.object({
  race: raceSchema,
  winner: raceResultSchema,
  pole: qualifyingResultSchema.nullable(),
  fastestLap: raceResultSchema.nullable(),
});

export type CircuitEdition = z.infer<typeof circuitEditionSchema>;

export const circuitDriverRecordSchema = z.object({
  driver: driverSchema,
  count: z.number().int().positive(),
});

export type CircuitDriverRecord = z.infer<typeof circuitDriverRecordSchema>;

export const circuitConstructorRecordSchema = z.object({
  constructor: constructorSchema,
  count: z.number().int().positive(),
});

export type CircuitConstructorRecord = z.infer<
  typeof circuitConstructorRecordSchema
>;

export const circuitRecordSchema = z.object({
  drivers: z.array(circuitDriverRecordSchema),
  constructors: z.array(circuitConstructorRecordSchema),
});

export type CircuitRecord = z.infer<typeof circuitRecordSchema>;

export const circuitHistorySchema = z.object({
  circuit: circuitSchema,
  editions: z.array(circuitEditionSchema),
  totalEditions: z.number().int().nonnegative(),
  firstSeason: z.number().int().min(1950).nullable(),
  lastSeason: z.number().int().min(1950).nullable(),
  wins: circuitRecordSchema,
  poles: circuitRecordSchema,
});

export type CircuitHistory = z.infer<typeof circuitHistorySchema>;
