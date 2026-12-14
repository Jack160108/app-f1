import { z } from "zod";

import { driverSchema } from "./driver";

export const driverCareerSeasonSchema = z.object({
  season: z.number().int().min(1950),
  races: z.number().int().nonnegative(),
  wins: z.number().int().nonnegative(),
  podiums: z.number().int().nonnegative(),
  poles: z.number().int().nonnegative(),
  fastestLaps: z.number().int().nonnegative(),
});

export type DriverCareerSeason = z.infer<typeof driverCareerSeasonSchema>;

export const driverCareerSchema = z.object({
  driver: driverSchema,
  seasons: z.array(driverCareerSeasonSchema),
  totalRaces: z.number().int().nonnegative(),
  totalWins: z.number().int().nonnegative(),
  totalPodiums: z.number().int().nonnegative(),
  totalPoles: z.number().int().nonnegative(),
  totalFastestLaps: z.number().int().nonnegative(),
  totalSeasons: z.number().int().nonnegative(),
  firstSeason: z.number().int().min(1950).nullable(),
  lastSeason: z.number().int().min(1950).nullable(),
});

export type DriverCareer = z.infer<typeof driverCareerSchema>;
