import { z } from "zod";

const timingValueSchema = z
  .object({
    Value: z.string().optional(),
    Status: z.number().optional(),
    OverallFastest: z.boolean().optional(),
    PersonalFastest: z.boolean().optional(),
    Lap: z.number().optional(),
  })
  .passthrough();

export type RawTimingValue = z.infer<typeof timingValueSchema>;

const sectorTimingSchema = z
  .object({
    Value: z.string().optional(),
    PreviousValue: z.string().optional(),
    Status: z.number().optional(),
    Segments: z
      .array(
        z.object({
          Status: z.number().optional(),
        }).passthrough(),
      )
      .optional(),
  })
  .passthrough();

export type RawSectorTiming = z.infer<typeof sectorTimingSchema>;

const sectorsSchema = z
  .union([z.array(sectorTimingSchema), z.record(z.string(), sectorTimingSchema)])
  .optional();

export type RawSectors = z.infer<typeof sectorsSchema>;

const timingLineSchema = z
  .object({
    RacingNumber: z.string().optional(),
    Line: z.number().optional(),
    Position: z.string().optional(),
    ShowPosition: z.boolean().optional(),
    GapToLeader: z.string().optional(),
    IntervalToPositionAhead: z
      .object({
        Value: z.string().optional(),
        Catching: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
    NumberOfLaps: z.number().optional(),
    LastLapTime: timingValueSchema.optional(),
    BestLapTime: timingValueSchema.optional(),
    InPit: z.boolean().optional(),
    PitOut: z.boolean().optional(),
    Retired: z.boolean().optional(),
    Stopped: z.boolean().optional(),
    Sectors: sectorsSchema,
  })
  .passthrough();

export type RawTimingLine = z.infer<typeof timingLineSchema>;

export const rawTimingDataSchema = z
  .object({
    Lines: z.record(z.string(), timingLineSchema).optional(),
  })
  .passthrough();

export type RawTimingData = z.infer<typeof rawTimingDataSchema>;

const stintSchema = z
  .object({
    Compound: z.string().optional(),
    New: z.string().optional(),
    TotalLaps: z.number().optional(),
    StartLaps: z.number().optional(),
    LapStart: z.number().optional(),
    LapEnd: z.number().optional(),
  })
  .passthrough();

export type RawStint = z.infer<typeof stintSchema>;

const timingAppLineSchema = z
  .object({
    RacingNumber: z.string().optional(),
    Line: z.number().optional(),
    GridPos: z.string().optional(),
    Stints: z
      .union([z.array(stintSchema), z.record(z.string(), stintSchema)])
      .optional(),
  })
  .passthrough();

export type RawTimingAppLine = z.infer<typeof timingAppLineSchema>;

export const rawTimingAppDataSchema = z
  .object({
    Lines: z.record(z.string(), timingAppLineSchema).optional(),
  })
  .passthrough();

export type RawTimingAppData = z.infer<typeof rawTimingAppDataSchema>;

const driverSchema = z
  .object({
    RacingNumber: z.string().optional(),
    BroadcastName: z.string().optional(),
    FullName: z.string().optional(),
    Tla: z.string().optional(),
    Line: z.number().optional(),
    TeamName: z.string().optional(),
    TeamColour: z.string().optional(),
    FirstName: z.string().optional(),
    LastName: z.string().optional(),
    CountryCode: z.string().optional(),
  })
  .passthrough();

export const rawDriverListSchema = z.record(z.string(), driverSchema);

export type RawDriverList = z.infer<typeof rawDriverListSchema>;

export const rawSessionInfoSchema = z
  .object({
    Meeting: z
      .object({
        Key: z.number(),
        Name: z.string(),
        OfficialName: z.string().optional(),
        Location: z.string().optional(),
        Country: z
          .object({
            Code: z.string().optional(),
            Name: z.string().optional(),
          })
          .passthrough()
          .optional(),
        Circuit: z
          .object({
            ShortName: z.string().optional(),
          })
          .passthrough()
          .optional(),
      })
      .passthrough(),
    Key: z.number(),
    Type: z.string().optional(),
    Name: z.string(),
    StartDate: z.string(),
    EndDate: z.string(),
    GmtOffset: z.string().optional(),
    Path: z.string().optional(),
    SessionStatus: z.string().optional(),
    ArchiveStatus: z
      .object({
        Status: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export type RawSessionInfo = z.infer<typeof rawSessionInfoSchema>;

export const rawSessionStatusSchema = z
  .object({
    Status: z.string().optional(),
  })
  .passthrough();

export const rawTrackStatusSchema = z
  .object({
    Status: z.union([z.string(), z.number()]).optional(),
    Message: z.string().optional(),
  })
  .passthrough();

export type RawTrackStatus = z.infer<typeof rawTrackStatusSchema>;

export const rawLapCountSchema = z
  .object({
    CurrentLap: z.number().optional(),
    TotalLaps: z.number().optional(),
  })
  .passthrough();

export type RawLapCount = z.infer<typeof rawLapCountSchema>;

export const rawWeatherSchema = z
  .object({
    AirTemp: z.string().optional(),
    TrackTemp: z.string().optional(),
    Humidity: z.string().optional(),
    WindSpeed: z.string().optional(),
    WindDirection: z.string().optional(),
    Rainfall: z.string().optional(),
  })
  .passthrough();

export type RawWeather = z.infer<typeof rawWeatherSchema>;

export const rawExtrapolatedClockSchema = z
  .object({
    Remaining: z.string().optional(),
  })
  .passthrough();

export type RawExtrapolatedClock = z.infer<typeof rawExtrapolatedClockSchema>;

const raceControlMessageSchema = z
  .object({
    Utc: z.string().optional(),
    Lap: z.number().optional(),
    Category: z.string().optional(),
    Message: z.string(),
    Flag: z.string().optional(),
    Scope: z.string().optional(),
    Sector: z.number().optional(),
    Status: z.string().optional(),
  })
  .passthrough();

export type RawRaceControlMessage = z.infer<typeof raceControlMessageSchema>;

export const rawRaceControlMessagesSchema = z
  .object({
    Messages: z
      .union([
        z.array(raceControlMessageSchema),
        z.record(z.string(), raceControlMessageSchema),
      ])
      .optional(),
  })
  .passthrough();

export type RawRaceControlMessages = z.infer<
  typeof rawRaceControlMessagesSchema
>;

const topThreeLineSchema = z
  .object({
    Position: z.string().optional(),
    ShowPosition: z.boolean().optional(),
    RacingNumber: z.string().optional(),
    Tla: z.string().optional(),
    BroadcastName: z.string().optional(),
    FullName: z.string().optional(),
    Team: z.string().optional(),
    TeamColour: z.string().optional(),
    LapTime: z.string().optional(),
    DiffToLeader: z.string().optional(),
    OverallFastest: z.boolean().optional(),
  })
  .passthrough();

export const rawTopThreeSchema = z
  .object({
    Withheld: z.boolean().optional(),
    Lines: z.array(topThreeLineSchema).optional(),
  })
  .passthrough();

export type RawTopThree = z.infer<typeof rawTopThreeSchema>;

export const rawHeartbeatSchema = z
  .object({
    Utc: z.string().optional(),
  })
  .passthrough();

export const signalrMessageSchema = z
  .object({
    type: z.number(),
    target: z.string().optional(),
    arguments: z.array(z.unknown()).optional(),
  })
  .passthrough();

export type SignalRMessage = z.infer<typeof signalrMessageSchema>;

export const legacyFeedMessageSchema = z
  .object({
    A: z.array(z.unknown()).min(2),
  })
  .passthrough();

export interface FeedMessage {
  topic: string;
  data: unknown;
  timestamp: string | null;
}

export function parseFeedMessage(value: unknown): FeedMessage | null {
  const signalr = signalrMessageSchema.safeParse(value);
  if (
    signalr.success &&
    signalr.data.type === 1 &&
    signalr.data.target === "feed"
  ) {
    const [topic, data, timestamp] = signalr.data.arguments ?? [];
    return typeof topic === "string"
      ? { topic, data, timestamp: typeof timestamp === "string" ? timestamp : null }
      : null;
  }

  const legacy = legacyFeedMessageSchema.safeParse(value);
  if (legacy.success) {
    const [topic, data, timestamp] = legacy.data.A;
    return typeof topic === "string"
      ? { topic, data, timestamp: typeof timestamp === "string" ? timestamp : null }
      : null;
  }

  return null;
}
