/* eslint-disable */
/* eslint-disable */
// eslint-disable-file
import type { z } from "zod";

import {
  createHttpClient,
  HttpError,
  type FetchLike,
  type HttpClient,
} from "@/lib/http";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

import {
  openF1DriverSchema,
  openF1IntervalSchema,
  openF1LapSchema,
  openF1OvertakeSchema,
  openF1PitSchema,
  openF1PositionSchema,
  openF1RaceControlSchema,
  openF1SessionResultSchema,
  openF1SessionSchema,
  openF1StintSchema,
  openF1TeamRadioSchema,
  openF1TokenSchema,
  openF1WeatherSchema,
  type RawOpenF1Driver,
  type RawOpenF1Interval,
  type RawOpenF1Lap,
  type RawOpenF1Overtake,
  type RawOpenF1Pit,
  type RawOpenF1Position,
  type RawOpenF1RaceControl,
  type RawOpenF1Session,
  type RawOpenF1SessionResult,
  type RawOpenF1Stint,
  type RawOpenF1TeamRadio,
  type RawOpenF1Weather,
} from "./schemas";

export const OPENF1_BASE_URL = "https://api.openf1.org/v1/";
export const OPENF1_TOKEN_URL = "https://api.openf1.org/token";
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
  getLaps(sessionKey: number): Promise<RawOpenF1Lap[]>;
  getIntervals(sessionKey: number): Promise<RawOpenF1Interval[]>;
  getPositions(sessionKey: number): Promise<RawOpenF1Position[]>;
}

export interface OpenF1ClientOptions {
  http?: HttpClient;
  rateLimiter?: RateLimiter;
  baseUrl?: string;
  userAgent?: string;
  accessToken?: string | null;
  username?: string | null;
  password?: string | null;
  tokenUrl?: string;
  fetch?: FetchLike;
  now?: () => number;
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
  const tokenUrl = options.tokenUrl ?? OPENF1_TOKEN_URL;
  const fetchImpl: FetchLike =
    options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const now = options.now ?? Date.now;
  const staticToken =
    options.accessToken !== undefined
      ? options.accessToken
      : (process.env.OPENF1_API_KEY?.trim() ?? null);
  const username =
    options.username !== undefined
      ? options.username
      : (process.env.OPENF1_USERNAME?.trim() ?? null);
  const password =
    options.password !== undefined
      ? options.password
      : (process.env.OPENF1_PASSWORD?.trim() ?? null);
  const hasCredentials = Boolean(username && password);

  let cachedToken: string | null = hasCredentials ? null : staticToken;
  let tokenExpiresAt = cachedToken === null ? 0 : Number.POSITIVE_INFINITY;
  let tokenRequest: Promise<string | null> | null = null;

  async function fetchAccessToken(): Promise<string | null> {
    if (!username || !password) {
      return cachedToken;
    }

    const response = await fetchImpl(tokenUrl, {
      method: "POST",
      headers: {
        accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ username, password }).toString(),
    });

    if (!response.ok) {
      throw new HttpError(
        "http",
        `OpenF1 token request failed with HTTP ${response.status}`,
        { url: tokenUrl, status: response.status },
      );
    }

    const payload: unknown = await response.json();
    const parsed = openF1TokenSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(
        "OpenF1 token response does not match the expected schema",
      );
    }

    cachedToken = parsed.data.access_token;
    const expiresIn = Number(parsed.data.expires_in);
    tokenExpiresAt =
      Number.isFinite(expiresIn) && expiresIn > 0
        ? now() + expiresIn * 1000 - 60_000
        : now() + 55 * 60_000;
    return cachedToken;
  }

  async function getAccessToken(forceRefresh = false): Promise<string | null> {
    if (!forceRefresh && cachedToken !== null && now() < tokenExpiresAt) {
      return cachedToken;
    }
    if (!hasCredentials) {
      return staticToken;
    }
    tokenRequest ??= fetchAccessToken().finally(() => {
      tokenRequest = null;
    });
    return tokenRequest;
  }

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
    let authRetried = false;
    for (;;) {
      const token = await getAccessToken(authRetried);
      const headers: Record<string, string> = { "User-Agent": userAgent };
      if (token !== null) {
        headers.Authorization = `Bearer ${token}`;
      }

      try {
        payload = await http.getJson(url.toString(), {
          headers,
          beforeRequest: () => rateLimiter.acquire(),
        });
        break;
      } catch (error) {
        if (
          error instanceof HttpError &&
          error.status === 401 &&
          token !== null &&
          !authRetried
        ) {
          authRetried = true;
          continue;
        }
        if (error instanceof HttpError && error.status === 404) {
          return [];
        }
        throw error;
      }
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
      return request(
        "sessions",
        {
          year: query.year,
          session_name: query.sessionName,
        },
        openF1SessionSchema.array(),
      );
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

    getLaps(sessionKey) {
      return request(
        "laps",
        { session_key: sessionKey },
        openF1LapSchema.array(),
      );
    },

    getIntervals(sessionKey) {
      return request(
        "intervals",
        { session_key: sessionKey },
        openF1IntervalSchema.array(),
      );
    },

    getPositions(sessionKey) {
      return request(
        "position",
        { session_key: sessionKey },
        openF1PositionSchema.array(),
      );
    },
  };
}
