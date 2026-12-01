import { createHttpClient, type HttpClient } from "@/lib/http";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

export interface SessionInfo {
  session_key: number;
  isCancelled: boolean;
  date_start: string;
  date_end: string;
}

export const OPENAF1_BASE_URL = "https://api.openf1.org/v1/";

export interface OpenF1LiveClient {
  getCurrentSession(): Promise<{ sessionKey: number } | null>;
  subscribe(
    sessionKey: number,
    onUpdate: (snapshot: import("@/domain").LiveSnapshot) => void,
  ): () => void;
  replaySession(
    sessionKey: number,
    onUpdate: (snapshot: import("@/domain").LiveSnapshot) => void,
  ): () => void;
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export function createOpenF1LiveClient(
  options: {
    rateLimiter: RateLimiter;
    userAgent?: string;
    timeoutMs?: number;
    sleep?: (ms: number) => Promise<void>;
    mockSessions?: Map<number, import("@/domain").LiveSnapshot>;
  } = {
    rateLimiter: new TokenBucketRateLimiter({
      burst: 3,
      sustained: 30,
      sustainedIntervalMs: 60 * 1000,
      now: Date.now,
      sleep: defaultSleep,
    }),
    userAgent: "PITWALL/0.1.0",
    timeoutMs: 10_000,
    sleep: defaultSleep,
    mockSessions: new Map(),
  },
) {
  const rateLimiter = options.rateLimiter;
  const userAgent = options.userAgent ?? "PITWALL/0.1.0";
  const sleep = options.sleep ?? defaultSleep;
  const mockSessions = options.mockSessions ?? new Map();

  let authToken: string | null = null;
  let authExpiredAt = 0;

  async function refreshAuth(): Promise<string | null> {
    if (authToken && Date.now() < authExpiredAt - 30_000) {
      return authToken;
    }

    try {
      const result = await createHttpClient().getJson(
        `${OPENAF1_BASE_URL}token`,
      );

      authToken = (result as { token?: string }).token ?? null;
      authExpiredAt = Date.now() + 30 * 60 * 1000;
      return authToken;
    } catch {
      authToken = null;
      return null;
    }
  }

  async function requestJson<T>(
    path: string,
  ): Promise<T> {
    await rateLimiter.acquire();

    const token = await refreshAuth();

    const headers: Record<string, string> = {
      "User-Agent": userAgent,
      ...(token ? { "X-Auth-Token": token } : {}),
    };

    const result = await createHttpClient().getJson(
      `${OPENAF1_BASE_URL}${path}`,
      { headers } as Parameters<HttpClient["getJson"]>[1],
    );

    return result as unknown as T;
  }

  async function getCurrentSessionInternal(): Promise<{ sessionKey: number } | null> {
    try {
      const sessions = await requestJson<SessionInfo[]>("sessions");
      if (!sessions || sessions.length === 0) {
        return null;
      }
      const now = new Date();
      const current = sessions.find(
        (s) =>
          !s.isCancelled &&
          new Date(s.date_start) <= now &&
          new Date(s.date_end) >= now,
      );
      if (current) {
        return { sessionKey: current.session_key };
      }
      return null;
    } catch {
      return null;
    }
  }

  function createSSEClient(
    sessionKey: number,
    onMessage: (data: MessageEvent) => void,
  ): () => void {
    const url = `${OPENAF1_BASE_URL}/sessions/${sessionKey}/status?override_timestamp=true`;
    const eventSource = new EventSource(url);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data || "{}");
      onMessage(event as unknown as MessageEvent);
    };

    eventSource.onerror = (error) => {
      console.error("OpenF1 SSE error:", error);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }

  return {
    async getCurrentSession() {
      const session = await getCurrentSessionInternal();
      if (!session) {
        return null;
      }
      if (mockSessions.has(session.sessionKey)) {
        return session;
      }
      return session;
    },

    subscribe(
      sessionKey: number,
      onUpdate: (snapshot: import("@/domain").LiveSnapshot) => void,
    ) {
      return createSSEClient(sessionKey, (event) => {
        const data = JSON.parse(event.data || "{}");
        const snapshot: import("@/domain").LiveSnapshot = {
          sessionKey: data.session_key ?? 0,
          meetingKey: data.meeting_key ?? 0,
          sessionName: data.session_name ?? "Unknown",
          sessionType: data.session_type ?? "unknown",
          dateStart: data.date_start ?? "",
          dateEnd: data.date_end ?? "",
          year: data.year ?? 0,
          positionCount: data.position_count ?? 0,
          lastUpdate: data.last_update ?? "",
          positions: data.position ?? [],
          weather: data.weather
            ? {
                temperature: data.air_temperature ?? null,
                trackTemperature: data.track_temperature ?? null,
                humidity: data.air_humidity ?? null,
                windSpeed: data.wind_speed ?? null,
              }
            : null,
          flags: data.flags ?? [],
          messages: data.messages ?? [],
        };
        onUpdate(snapshot);
      });
    },

    replaySession(
      sessionKey: number,
      onUpdate: (snapshot: import("@/domain").LiveSnapshot) => void,
    ) {
      const session = mockSessions.get(sessionKey);
      if (!session) {
        throw new Error(`No mock session found for sessionKey ${sessionKey}`);
      }

      let index = 0;
      const interval = setInterval(() => {
        if (index >= session.positions.length) {
          clearInterval(interval);
          return;
        }
        onUpdate(session.positions[index]);
        index++;
      }, 1000);

      return () => {
        clearInterval(interval);
      };
    },
  };
}