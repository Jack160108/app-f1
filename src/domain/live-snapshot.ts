import { z } from "zod";

import { timingSchema } from "./common";
import { liveSessionSchema } from "./live-session";

export const livePositionSchema = z.object({
  driverNumber: z.string().min(1),
  code: z.string().nullable(),
  name: z.string().min(1),
  team: z.string().nullable(),
  teamColour: z.string().nullable(),
  position: z.number().int().positive(),
  gridPosition: z.number().int().positive().nullable(),
  laps: z.number().int().nonnegative().nullable(),
  gapToLeader: z.string().nullable(),
  interval: z.string().nullable(),
  lastLap: timingSchema.nullable(),
  bestLap: timingSchema.nullable(),
  tyre: z.string().nullable(),
  tyreAge: z.number().int().nonnegative().nullable(),
  inPit: z.boolean(),
  retired: z.boolean(),
  stopped: z.boolean(),
  overallFastest: z.boolean(),
  personalFastest: z.boolean(),
  trackProgress: z.number().min(0).max(1).nullable(),
});

export type LivePosition = z.infer<typeof livePositionSchema>;

export const liveWeatherSchema = z.object({
  airTemperature: z.number().nullable(),
  trackTemperature: z.number().nullable(),
  humidity: z.number().nullable(),
  windSpeed: z.number().nullable(),
  windDirection: z.number().nullable(),
  rainfall: z.boolean().nullable(),
});

export type LiveWeather = z.infer<typeof liveWeatherSchema>;

export const liveTrackStatusSchema = z.object({
  status: z.string().min(1),
  message: z.string().min(1),
});

export type LiveTrackStatus = z.infer<typeof liveTrackStatusSchema>;

export const liveMessageSchema = z.object({
  utc: z.string().nullable(),
  lap: z.number().int().positive().nullable(),
  category: z.string().nullable(),
  flag: z.string().nullable(),
  scope: z.string().nullable(),
  sector: z.number().int().positive().nullable(),
  status: z.string().nullable(),
  message: z.string().min(1),
});

export type LiveMessage = z.infer<typeof liveMessageSchema>;

export const liveTopThreeEntrySchema = z.object({
  position: z.number().int().positive(),
  code: z.string().nullable(),
  name: z.string().min(1),
  team: z.string().nullable(),
  teamColour: z.string().nullable(),
  lapTime: z.string().nullable(),
  diffToLeader: z.string().nullable(),
  overallFastest: z.boolean(),
});

export type LiveTopThreeEntry = z.infer<typeof liveTopThreeEntrySchema>;

export const liveSnapshotSchema = z.object({
  session: liveSessionSchema,
  currentLap: z.number().int().positive().nullable(),
  totalLaps: z.number().int().positive().nullable(),
  remaining: z.string().nullable(),
  lastUpdate: z.string().min(1),
  positions: z.array(livePositionSchema),
  weather: liveWeatherSchema.nullable(),
  trackStatus: liveTrackStatusSchema.nullable(),
  flags: z.array(z.string()),
  messages: z.array(liveMessageSchema),
  topThree: z.array(liveTopThreeEntrySchema),
});

export type LiveSnapshot = z.infer<typeof liveSnapshotSchema>;
