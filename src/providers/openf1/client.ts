import { createHttpClient } from "@/lib/http";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

export const OPENAF1_BASE_URL = "https://api.openf1.org/v1/";
export const OPENAF1_RATE_LIMIT = {
  burst: 3,
  sustained: 30,
  sustainedIntervalMs: 60 * 1000,
} as const;

export interface OpenF1Client {
  getSessions(): Promise<SeasonSummary[]>;
  getMeeting(meetingKey: number): Promise<MeetingData>;
  getDrivers(meetingKey: number): Promise<DriverData[]>;
  getLaps(meetingKey: number, sessionKey: number): Promise<LapData[]>;
  getStints(meetingKey: number, sessionKey: number): Promise<StintData[]>;
  getPit(meetingKey: number, sessionKey: number): Promise<PitData[]>;
  getWeather(meetingKey: number, sessionKey: number): Promise<WeatherData[]>;
}

export interface SeasonSummary {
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

interface MeetingData {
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

interface DriverData {
  driverId: string;
  firstName: string;
  lastName: string;
  countryCode: string;
  permanentNumber: string | null;
}

interface LapData {
  driverId: string;
  lapNumber: number;
  stint: string | null;
  duration: string | null;
  date: string;
  time: string;
  isPersonalBest: boolean;
}

interface StintData {
  driverId: string;
  stint: string;
  duration: string | null;
  startTime: string | null;
  endTime: string | null;
}

interface PitData {
  driverId: string;
  lap: number;
  duration: string | null;
  time: string | null;
}

interface WeatherData {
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

export function createOpenF1Client(
  options: { rateLimiter: RateLimiter; userAgent?: string } = { rateLimiter: new TokenBucketRateLimiter(OPENAF1_RATE_LIMIT), userAgent: "PITWALL/0.1.0" },
): OpenF1Client {
  const rateLimiter = options.rateLimiter ?? new TokenBucketRateLimiter(OPENAF1_RATE_LIMIT);
  const userAgent = options.userAgent ?? "PITWALL/0.1.0";

  async function request<T>(path: string): Promise<T> {
    await rateLimiter.acquire();
    const result = await createHttpClient().getJson(`${OPENAF1_BASE_URL}${path}`, {
      headers: { "User-Agent": userAgent },
    });
    return (result as unknown) as T;
  }

  return {
    async getSessions() {
      return await request<SeasonSummary[]>("sessions");
    },

    async getMeeting(meetingKey: number) {
      return await request<MeetingData>(`meetings/${meetingKey}`);
    },

    async getDrivers(meetingKey: number) {
      return await request<DriverData[]>(`drivers?meeting_key=${meetingKey}`);
    },

    async getLaps(meetingKey: number, sessionKey: number) {
      return await request<LapData[]>(
        `laps?meeting_key=${meetingKey}&session_key=${sessionKey}`,
      );
    },

    async getStints(meetingKey: number, sessionKey: number) {
      return await request<StintData[]>(
        `stints?meeting_key=${meetingKey}&session_key=${sessionKey}`,
      );
    },

    async getPit(meetingKey: number, sessionKey: number) {
      return await request<PitData[]>(
        `pit?meeting_key=${meetingKey}&session_key=${sessionKey}`,
      );
    },

    async getWeather(meetingKey: number, sessionKey: number) {
      return await request<WeatherData[]>(
        `weather?meeting_key=${meetingKey}&session_key=${sessionKey}`,
      );
    },
  };
}