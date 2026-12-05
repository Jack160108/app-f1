import { z } from "zod";

const mrDataBaseShape = {
  xmlns: z.string(),
  series: z.string(),
  url: z.string(),
  limit: z.string(),
  offset: z.string(),
  total: z.string(),
};

const rawSeasonSchema = z.object({
  season: z.string(),
  url: z.string(),
});

const rawLocationSchema = z.object({
  lat: z.string(),
  long: z.string(),
  locality: z.string(),
  country: z.string(),
});

const rawCircuitSchema = z.object({
  circuitId: z.string(),
  url: z.string().optional(),
  circuitName: z.string(),
  Location: rawLocationSchema,
});

const rawDriverSchema = z.object({
  driverId: z.string(),
  permanentNumber: z.string().optional(),
  code: z.string().optional(),
  url: z.string().optional(),
  givenName: z.string(),
  familyName: z.string(),
  dateOfBirth: z.string().optional(),
  nationality: z.string().optional(),
});

const rawConstructorSchema = z.object({
  constructorId: z.string(),
  url: z.string().optional(),
  name: z.string(),
  nationality: z.string().optional(),
});

const rawSessionSchema = z.object({
  date: z.string(),
  time: z.string().optional(),
});

const rawRaceSchema = z.object({
  season: z.string(),
  round: z.string(),
  url: z.string().optional(),
  raceName: z.string(),
  Circuit: rawCircuitSchema,
  date: z.string(),
  time: z.string().optional(),
  FirstPractice: rawSessionSchema.optional(),
  SecondPractice: rawSessionSchema.optional(),
  ThirdPractice: rawSessionSchema.optional(),
  Qualifying: rawSessionSchema.optional(),
  Sprint: rawSessionSchema.optional(),
  SprintQualifying: rawSessionSchema.optional(),
  SprintShootout: rawSessionSchema.optional(),
});

const rawTimingSchema = z.object({
  millis: z.string().optional(),
  time: z.string(),
});

const rawFastestLapSchema = z.object({
  rank: z.string().optional(),
  lap: z.string().optional(),
  Time: rawTimingSchema.optional(),
  AverageSpeed: z
    .object({
      units: z.string(),
      speed: z.string(),
    })
    .optional(),
});

const rawResultSchema = z.object({
  number: z.string(),
  position: z.string(),
  positionText: z.string(),
  points: z.string(),
  Driver: rawDriverSchema,
  Constructor: rawConstructorSchema,
  grid: z.string().optional(),
  laps: z.string().optional(),
  status: z.string().optional(),
  Time: rawTimingSchema.optional(),
  FastestLap: rawFastestLapSchema.optional(),
});

const rawQualifyingResultSchema = z.object({
  number: z.string(),
  position: z.string().optional(),
  Driver: rawDriverSchema,
  Constructor: rawConstructorSchema,
  Q1: z.string().optional(),
  Q2: z.string().optional(),
  Q3: z.string().optional(),
});

const rawDriverStandingSchema = z.object({
  position: z.string().optional(),
  positionText: z.string(),
  points: z.string(),
  wins: z.string(),
  Driver: rawDriverSchema,
  Constructors: z.array(rawConstructorSchema),
});

const rawConstructorStandingSchema = z.object({
  position: z.string().optional(),
  positionText: z.string(),
  points: z.string(),
  wins: z.string(),
  Constructor: rawConstructorSchema,
});

const rawDriverStandingsListSchema = z.object({
  season: z.string(),
  round: z.string().nullable().optional(),
  DriverStandings: z.array(rawDriverStandingSchema),
});

const rawConstructorStandingsListSchema = z.object({
  season: z.string(),
  round: z.string().nullable().optional(),
  ConstructorStandings: z.array(rawConstructorStandingSchema),
});

const rawRaceWithResultsSchema = rawRaceSchema.extend({
  Results: z.array(rawResultSchema),
});

const rawRaceWithQualifyingSchema = rawRaceSchema.extend({
  QualifyingResults: z.array(rawQualifyingResultSchema),
});

const rawRaceWithSprintSchema = rawRaceSchema.extend({
  SprintResults: z.array(rawResultSchema),
});

const rawLapTimingSchema = z.object({
  driverId: z.string(),
  time: z.string().optional(),
  position: z.string().optional(),
});

const rawLapSchema = z.object({
  number: z.string(),
  Timings: z.array(rawLapTimingSchema),
});

const rawPitStopSchema = z.object({
  driverId: z.string(),
  lap: z.string(),
  stop: z.string().optional(),
  time: z.string().optional(),
  duration: z.string().optional(),
});

const rawRaceWithLapsSchema = rawRaceSchema.extend({
  Laps: z.array(rawLapSchema),
});

const rawRaceWithPitStopsSchema = rawRaceSchema.extend({
  PitStops: z.array(rawPitStopSchema),
});

export const rawSeasonsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    SeasonTable: z.object({
      season: z.string().optional(),
      Seasons: z.array(rawSeasonSchema),
    }),
  }),
});

export const rawScheduleResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceSchema),
    }),
  }),
});

export const rawResultsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceWithResultsSchema),
    }),
  }),
});

export const rawQualifyingResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceWithQualifyingSchema),
    }),
  }),
});

export const rawSprintResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceWithSprintSchema),
    }),
  }),
});

export const rawLapsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceWithLapsSchema),
    }),
  }),
});

export const rawPitStopsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    RaceTable: z.object({
      season: z.string().optional(),
      round: z.string().optional(),
      Races: z.array(rawRaceWithPitStopsSchema),
    }),
  }),
});

export const rawDriverStandingsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    StandingsTable: z.object({
      season: z.string().optional(),
      round: z.string().nullable().optional(),
      StandingsLists: z.array(rawDriverStandingsListSchema),
    }),
  }),
});

export const rawConstructorStandingsResponseSchema = z.object({
  MRData: z.object({
    ...mrDataBaseShape,
    StandingsTable: z.object({
      season: z.string().optional(),
      round: z.string().nullable().optional(),
      StandingsLists: z.array(rawConstructorStandingsListSchema),
    }),
  }),
});

export type RawSeason = z.infer<typeof rawSeasonSchema>;

export type RawCircuit = z.infer<typeof rawCircuitSchema>;

export type RawDriver = z.infer<typeof rawDriverSchema>;

export type RawConstructor = z.infer<typeof rawConstructorSchema>;

export type RawTiming = z.infer<typeof rawTimingSchema>;

export type RawFastestLap = z.infer<typeof rawFastestLapSchema>;

export type RawRace = z.infer<typeof rawRaceSchema>;

export type RawRaceWithResults = z.infer<typeof rawRaceWithResultsSchema>;

export type RawRaceWithQualifying = z.infer<typeof rawRaceWithQualifyingSchema>;

export type RawRaceWithSprint = z.infer<typeof rawRaceWithSprintSchema>;

export type RawLapTiming = z.infer<typeof rawLapTimingSchema>;

export type RawLap = z.infer<typeof rawLapSchema>;

export type RawPitStop = z.infer<typeof rawPitStopSchema>;

export type RawRaceWithLaps = z.infer<typeof rawRaceWithLapsSchema>;

export type RawRaceWithPitStops = z.infer<typeof rawRaceWithPitStopsSchema>;

export type RawResult = z.infer<typeof rawResultSchema>;

export type RawQualifyingResult = z.infer<typeof rawQualifyingResultSchema>;

export type RawDriverStanding = z.infer<typeof rawDriverStandingSchema>;

export type RawConstructorStanding = z.infer<
  typeof rawConstructorStandingSchema
>;

export type RawDriverStandingsList = z.infer<
  typeof rawDriverStandingsListSchema
>;

export type RawConstructorStandingsList = z.infer<
  typeof rawConstructorStandingsListSchema
>;

export type RawSeasonsResponse = z.infer<typeof rawSeasonsResponseSchema>;

export type RawScheduleResponse = z.infer<typeof rawScheduleResponseSchema>;

export type RawResultsResponse = z.infer<typeof rawResultsResponseSchema>;

export type RawQualifyingResponse = z.infer<typeof rawQualifyingResponseSchema>;

export type RawSprintResponse = z.infer<typeof rawSprintResponseSchema>;

export type RawLapsResponse = z.infer<typeof rawLapsResponseSchema>;

export type RawPitStopsResponse = z.infer<typeof rawPitStopsResponseSchema>;

export type RawDriverStandingsResponse = z.infer<
  typeof rawDriverStandingsResponseSchema
>;

export type RawConstructorStandingsResponse = z.infer<
  typeof rawConstructorStandingsResponseSchema
>;
