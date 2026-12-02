import type { z } from "zod";

import { createHttpClient, HttpError, type HttpClient } from "@/lib/http";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

import {
  openF1DriverSchema,
  openF1OvertakeSchema,
  openF1PitSchema,
  openF1RaceControlSchema,
  openF1SessionResultSchema,
  openF1SessionSchema,
  openF1StintSchema,
  openF1TeamRadioSchema,
  openF1WeatherSchema,
  type RawOpenF1Driver,
  type RawOpenF1Overtake,
  type RawOpenF1Pit,
  type RawOpenF1RaceControl,
  type RawOpenF1Session,
  type RawOpenF1SessionResult,
  type RawOpenF1Stint,
  type RawOpenF1TeamRadio,
  type RawOpenF1Weather,
} from "./schemas";

export const OPENF1_BASE_URL = "https://api.openf1.org/v1/";
export const OPENF1_RATE_LIMIT = {
  burst: 3,
  sustained: 30,
  sustainedIntervalMs: 60 * 1000,
} as const;

export interface OpenF1Client {
  getSessions(query: {
    year: number;
    sessionName?: string;
  }): Promise<RawOpenF1Session[]>;
  getDrivers(sessionKey: number): Promise<RawOpenF1Driver[]>;
  getStints(sessionKey: number): Promise<RawOpenF1Stint[]>;
  getPitStops(sessionKey: number): Promise<RawOpenF1Pit[]>;
  getWeather(sessionKey: number): Promise<RawOpenF1Weather[]>;
  getRaceControl(sessionKey: number): Promise<RawOpenF1RaceControl[]>;
  getTeamRadio(sessionKey: number): Promise<RawOpenF1TeamRadio[]>;
  getSessionResult(sessionKey: number): Promise<RawOpenF1SessionResult[]>;
  getOvertakes(sessionKey: number): Promise<RawOpenF1Overtake[]>;
}

export interface OpenF1ClientOptions {
  http?: HttpClient;
  rateLimiter?: RateLimiter;
  baseUrl?: string;
  userAgent?: string;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

function createDefaultRateLimiter(): RateLimiter {
  return new TokenBucketRateLimiter({
    ...OPENF1_RATE_LIMIT,
    now: Date.now,
    sleep: defaultSleep,
  });
}

export function createOpenF1Client(
  options: OpenF1ClientOptions = {},
): OpenF1Client {
  const http = options.http ?? createHttpClient();
  const rateLimiter = options.rateLimiter ?? createDefaultRateLimiter();
  const baseUrl = options.baseUrl ?? OPENF1_BASE_URL;
  const userAgent = options.userAgent ?? "PITWALL/0.1.0";

  async function request<T>(
    path: string,
    params: Record<string, string | number | undefined>,
    schema: z.ZodType<T[]>,
  ): Promise<T[]> {
    const url = new URL(path, baseUrl);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }

    let payload: unknown;
    try {
      payload = await http.getJson(url.toString(), {
        headers: { "User-Agent": userAgent },
        beforeRequest: () => rateLimiter.acquire(),
      });
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) {
        return [];
      }
      throw error;
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(
        `OpenF1 response for ${path} does not match the expected schema`,
      );
    }
    return parsed.data;
  }

  return {
    getSessions(query) {
      return request("sessions", {
        year: query.year,
        session_name: query.sessionName,
      }, openF1SessionSchema.array());
    },

    getDrivers(sessionKey) {
      return request(
        "drivers",
        { session_key: sessionKey },
        openF1DriverSchema.array(),
      );
    },

    getStints(sessionKey) {
      return request(
        "stints",
        { session_key: sessionKey },
        openF1StintSchema.array(),
      );
    },

    getPitStops(sessionKey) {
      return request(
        "pit",
        { session_key: sessionKey },
        openF1PitSchema.array(),
      );
    },

    getWeather(sessionKey) {
      return request(
        "weather",
        { session_key: sessionKey },
        openF1WeatherSchema.array(),
      );
    },

    getRaceControl(sessionKey) {
      return request(
        "race_control",
        { session_key: sessionKey },
        openF1RaceControlSchema.array(),
      );
    },

    getTeamRadio(sessionKey) {
      return request(
        "team_radio",
        { session_key: sessionKey },
        openF1TeamRadioSchema.array(),
      );
    },

    getSessionResult(sessionKey) {
      return request(
        "session_result",
        { session_key: sessionKey },
        openF1SessionResultSchema.array(),
      );
    },

    getOvertakes(sessionKey) {
      return request(
        "overtakes",
        { session_key: sessionKey },
        openF1OvertakeSchema.array(),
      );
    },
  };
}
