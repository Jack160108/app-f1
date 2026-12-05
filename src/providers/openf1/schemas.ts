import { z } from "zod";

export const openF1SessionSchema = z
  .object({
    session_key: z.number().int(),
    meeting_key: z.number().int(),
    year: z.number().int(),
    session_name: z.string(),
    session_type: z.string(),
    date_start: z.string(),
    date_end: z.string(),
    circuit_short_name: z.string().nullable().optional(),
    country_name: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    gmt_offset: z.string().nullable().optional(),
    is_cancelled: z.boolean().nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Session = z.infer<typeof openF1SessionSchema>;

export const openF1DriverSchema = z
  .object({
    session_key: z.number().int().optional(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    name_acronym: z.string().nullable().optional(),
    full_name: z.string().nullable().optional(),
    broadcast_name: z.string().nullable().optional(),
    first_name: z.string().nullable().optional(),
    last_name: z.string().nullable().optional(),
    team_name: z.string().nullable().optional(),
    team_colour: z.string().nullable().optional(),
    country_code: z.string().nullable().optional(),
    headshot_url: z.string().nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Driver = z.infer<typeof openF1DriverSchema>;

export const openF1StintSchema = z
  .object({
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    stint_number: z.number().int(),
    lap_start: z.number().int(),
    lap_end: z.number().int().nullable().optional(),
    compound: z.string().nullable().optional(),
    tyre_age_at_start: z.number().int().nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Stint = z.infer<typeof openF1StintSchema>;

export const openF1PitSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    lap_number: z.number().int(),
    pit_duration: z.number().nullable().optional(),
    lane_duration: z.number().nullable().optional(),
    stop_duration: z.number().nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Pit = z.infer<typeof openF1PitSchema>;

export const openF1WeatherSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    air_temperature: z.number().nullable().optional(),
    track_temperature: z.number().nullable().optional(),
    humidity: z.number().nullable().optional(),
    pressure: z.number().nullable().optional(),
    rainfall: z.number().nullable().optional(),
    wind_direction: z.number().nullable().optional(),
    wind_speed: z.number().nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Weather = z.infer<typeof openF1WeatherSchema>;

export const openF1RaceControlSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int().nullable().optional(),
    lap_number: z.number().int().nullable().optional(),
    category: z.string(),
    flag: z.string().nullable().optional(),
    scope: z.string().nullable().optional(),
    sector: z.number().int().nullable().optional(),
    qualifying_phase: z.number().int().nullable().optional(),
    message: z.string(),
  })
  .passthrough();

export type RawOpenF1RaceControl = z.infer<typeof openF1RaceControlSchema>;

export const openF1TeamRadioSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    recording_url: z.string(),
  })
  .passthrough();

export type RawOpenF1TeamRadio = z.infer<typeof openF1TeamRadioSchema>;

export const openF1SessionResultSchema = z
  .object({
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    position: z.number().int().nullable(),
    number_of_laps: z.number().int().nullable().optional(),
    points: z.number().nullable().optional(),
    dnf: z.boolean().nullable().optional(),
    dns: z.boolean().nullable().optional(),
    dsq: z.boolean().nullable().optional(),
    duration: z.number().nullable().optional(),
    gap_to_leader: z.union([z.number(), z.string(), z.null()]).optional(),
  })
  .passthrough();

export type RawOpenF1SessionResult = z.infer<typeof openF1SessionResultSchema>;

export const openF1OvertakeSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    overtaking_driver_number: z.number().int(),
    overtaken_driver_number: z.number().int(),
    position: z.number().int(),
  })
  .passthrough();

export type RawOpenF1Overtake = z.infer<typeof openF1OvertakeSchema>;

export const openF1LapSchema = z
  .object({
    date_start: z.string().nullable().optional(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    lap_number: z.number().int(),
    lap_duration: z.number().nullable().optional(),
    duration_sector_1: z.number().nullable().optional(),
    duration_sector_2: z.number().nullable().optional(),
    duration_sector_3: z.number().nullable().optional(),
    i1_speed: z.number().nullable().optional(),
    i2_speed: z.number().nullable().optional(),
    st_speed: z.number().nullable().optional(),
    is_pit_out_lap: z.boolean().nullable().optional(),
    segments_sector_1: z.array(z.number().nullable()).nullable().optional(),
    segments_sector_2: z.array(z.number().nullable()).nullable().optional(),
    segments_sector_3: z.array(z.number().nullable()).nullable().optional(),
  })
  .passthrough();

export type RawOpenF1Lap = z.infer<typeof openF1LapSchema>;

export const openF1IntervalSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    gap_to_leader: z.union([z.number(), z.string(), z.null()]).optional(),
    interval: z.union([z.number(), z.string(), z.null()]).optional(),
  })
  .passthrough();

export type RawOpenF1Interval = z.infer<typeof openF1IntervalSchema>;

export const openF1PositionSchema = z
  .object({
    date: z.string(),
    session_key: z.number().int(),
    meeting_key: z.number().int().optional(),
    driver_number: z.number().int(),
    position: z.number().int(),
  })
  .passthrough();

export type RawOpenF1Position = z.infer<typeof openF1PositionSchema>;

export const openF1TokenSchema = z
  .object({
    access_token: z.string().min(1),
    expires_in: z.union([z.string(), z.number()]),
    token_type: z.string().optional(),
  })
  .passthrough();

export type OpenF1Token = z.infer<typeof openF1TokenSchema>;
