import { createHttpClient } from "@/lib/http";
import type { HttpClient } from "@/lib/http";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

export const OPENAF1_BASE_URL = "https://api.openf1.org/v1/";
export const OPENAF1_RATE_LIMIT = {
  burst: 3,
  sustained: 30,
  sustainedIntervalMs: 60 * 1000,
} as const;

export interface OpenF1Client {
  getSessions(): Promise<any[]>;
  getMeeting(meetingKey: number): Promise<any>;
  getDrivers(meetingKey: number): Promise<any[]>;
  getLaps(meetingKey: number, sessionKey: number): Promise<any[]>;
  getStints(meetingKey: number, sessionKey: number): Promise<any[]>;
  getPit(meetingKey: number, sessionKey: number): Promise<any[]>;
  getWeather(meetingKey: number, sessionKey: number): Promise<any[]>;
}

export function createOpenF1Client(
  options: { rateLimiter?: RateLimiter; userAgent?: string } = {},
): OpenF1Client {
  const rateLimiter = options.rateLimiter ?? new TokenBucketRateLimiter(OPENAF1_RATE_LIMIT);
  const userAgent = options.userAgent ?? "PITWALL/0.1.0";

  async function getJson(path: string): Promise<any> {
    await rateLimiter.acquire();
    return await createHttpClient().getJson(`${OPENAF1_BASE_URL}${path}`, {
      headers: { "User-Agent": userAgent },
    }) as any;
  }

  return {
    async getSessions() {
      return await getJson("sessions");
    },

    async getMeeting(meetingKey: number) {
      return await getJson(`meetings/${meetingKey}`);
    },

    async getDrivers(meetingKey: number) {
      return await getJson(`drivers?meeting_key=${meetingKey}`);
    },

    async getLaps(meetingKey: number, sessionKey: number) {
      return await getJson(`laps?meeting_key=${meetingKey}&session_key=${sessionKey}`);
    },

    async getStints(meetingKey: number, sessionKey: number) {
      return await getJson(`stints?meeting_key=${meetingKey}&session_key=${sessionKey}`);
    },

    async getPit(meetingKey: number, sessionKey: number) {
      return await getJson(`pit?meeting_key=${meetingKey}&session_key=${sessionKey}`);
    },

    async getWeather(meetingKey: number, sessionKey: number) {
      return await getJson(`weather?meeting_key=${meetingKey}&session_key=${sessionKey}`);
    },
  };
}