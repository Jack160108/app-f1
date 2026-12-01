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
