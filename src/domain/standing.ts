import { z } from "zod";

import { constructorSchema } from "./constructor";
import { pointsSchema } from "./common";
import { driverSchema } from "./driver";

export const driverStandingSchema = z.object({
  position: z.number().int().positive().nullable(),
  points: pointsSchema,
  wins: z.number().int().nonnegative(),
  driver: driverSchema,
  constructors: z.array(constructorSchema),
});

export type DriverStanding = z.infer<typeof driverStandingSchema>;

export const constructorStandingSchema = z.object({
  position: z.number().int().positive().nullable(),
  points: pointsSchema,
  wins: z.number().int().nonnegative(),
  constructor: constructorSchema,
});

export type ConstructorStanding = z.infer<typeof constructorStandingSchema>;

export const driverProgressionPointSchema = z.object({
  round: z.number().int().positive(),
  position: z.number().int().positive().nullable(),
  totalPoints: pointsSchema,
});

export type DriverProgressionPoint = z.infer<
  typeof driverProgressionPointSchema
>;

export const constructorProgressionPointSchema = z.object({
  round: z.number().int().positive(),
  position: z.number().int().positive().nullable(),
  totalPoints: pointsSchema,
});

export type ConstructorProgressionPoint = z.infer<
  typeof constructorProgressionPointSchema
>;

export const driverChampionshipProgressionSchema = z.object({
  driver: driverSchema,
  constructor: constructorSchema,
  progression: z.array(driverProgressionPointSchema),
});

export type DriverChampionshipProgression = z.infer<
  typeof driverChampionshipProgressionSchema
>;

export const constructorChampionshipProgressionSchema = z.object({
  constructor: constructorSchema,
  progression: z.array(constructorProgressionPointSchema),
});

export type ConstructorChampionshipProgression = z.infer<
  typeof constructorChampionshipProgressionSchema
>;

export const championshipProgressionSchema = z.object({
  season: z.number().int().positive(),
  totalRounds: z.number().int().positive(),
  drivers: z.array(driverChampionshipProgressionSchema),
  constructors: z.array(constructorChampionshipProgressionSchema),
});

export type ChampionshipProgression = z.infer<
  typeof championshipProgressionSchema
>;
