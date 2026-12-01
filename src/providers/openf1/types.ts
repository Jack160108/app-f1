import { z } from "zod";

const rawSessionSchema = z.object({
  session_key: z.number(),
  session_name: z.string(),
  session_type: z.string(),
  date_start: z.string(),
  date_end: z.string(),
  meeting_key: z.number(),
  circuit_key: z.number(),
  country_code: z.string(),
  year: z.number(),
  gmt_offset: z.string().optional(),
  is_cancelled: z.boolean(),
});

const rawDriverSchema = z.object({
  driver_id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  country_code: z.string().optional(),
  permanent_number: z.string().optional(),
});

const rawLapSchema = z.object({
  driver_id: z.string(),
  lap_number: z.number(),
  stint: z.string().optional(),
  duration: z.string().optional(),
  date: z.string(),
  time: z.string(),
  is_personal_best: z.boolean().optional(),
});

const rawPitStopSchema = z.object({
  driver_id: z.string(),
  lap_number: z.number(),
  duration: z.string().optional(),
  time: z.string().optional(),
  pit_duration: z.string().optional(),
});

const rawWeatherSchema = z.object({
  air_temperature: z.number().optional(),
  track_temperature: z.number().optional(),
  air_humidity: z.number().optional(),
  wind_speed: z.number().optional(),
  wind_direction: z.number().optional(),
  precipitation: z.number().optional(),
  rain_intensity: z.number().optional(),
  rain_start_timestamp: z.string().optional(),
  location: z.string().optional(),
  time_stamp: z.string().optional(),
});

export type RawSession = z.infer<typeof rawSessionSchema>;
export type RawDriver = z.infer<typeof rawDriverSchema>;
export type RawLap = z.infer<typeof rawLapSchema>;
export type RawPitStop = z.infer<typeof rawPitStopSchema>;
export type RawWeather = z.infer<typeof rawWeatherSchema>;

// Mapped types for OpenF1 data (used for enriching race page 2023+)
export interface MappedLap {
  driverId: string;
  driver: {
    id: string;
    code: string | null;
    firstName: string;
    lastName: string;
    nationality: string | null;
  };
  lapNumber: number;
  stint: string | null;
  duration: string | null;
  date: string;
  time: string;
  isPersonalBest: boolean;
}

export interface MappedPitStop {
  driverId: string;
  driver: {
    id: string;
    code: string | null;
    firstName: string;
    lastName: string;
    nationality: string | null;
  };
  lap: number;
  duration: string | null;
  time: string | null;
  pitDuration: string | null;
}

export interface MappedWeather {
  temperature: number | null;
  trackTemperature: number | null;
  humidity: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  precipitation: number | null;
  rainIntensity: number | null;
  rainStartTimestamp: string | null;
  location: string | null;
  timeStamp: string | null;
}

export interface MappedSession {
  sessionKey: number;
  sessionName: string;
  sessionType: string;
  dateStart: string;
  dateEnd: string;
  meetingKey: number;
  circuitKey: number;
  countryCode: string;
  year: number;
  gmtOffset: string;
  isCancelled: boolean;
}