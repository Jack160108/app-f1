import { z } from "zod";

import {
  rawSessionInfoSchema,
  signalrMessageSchema,
  type RawSessionInfo,
} from "./schemas";

export const F1_LIVE_BASE_URL = "https://livetiming.formula1.com";

export const F1_LIVE_TOPICS = [
  "Heartbeat",
  "SessionInfo",
  "SessionStatus",
  "TimingData",
  "TimingAppData",
  "LapCount",
  "DriverList",
  "RaceControlMessages",
  "TrackStatus",
  "WeatherData",
  "ExtrapolatedClock",
  "TopThree",
] as const;

const negotiateSchema = z
  .object({
    connectionToken: z.string().min(1),
    connectionId: z.string().optional(),
    availableTransports: z.array(z.unknown()).optional(),
  })
  .passthrough();

export interface F1LiveClientOptions {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  topics?: readonly string[];
  sessionInfoTtlMs?: number;
}

export interface F1LiveClient {
  getSessionInfo(): Promise<RawSessionInfo | null>;
  connect(handlers: {
    onTopic: (topic: string, data: unknown, timestamp: string | null) => void;
    onStatus?: (status: "connecting" | "connected" | "disconnected") => void;
  }): () => void;
}

function requestHeaders(): Record<string, string> {
  return {
    "User-Agent": "PITWALL/0.1.0",
    Referer: "https://www.formula1.com/",
  };
}

function getCookies(headers: Headers): string {
  const headersWithCookies = headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies = headersWithCookies.getSetCookie?.() ?? [];
  return cookies.map((cookie) => cookie.split(";")[0]).join("; ");
}

function sseData(block: string): string {
  return block
    .split(/\r?\n/)
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trimStart())
    .join("\n");
}

async function readEventStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (data: string) => void,
  signal: AbortSignal,
): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      while (true) {
        const boundary = buffer.match(/\r?\n\r?\n/);
        if (!boundary || boundary.index === undefined) {
          break;
        }
        const block = buffer.slice(0, boundary.index);
        buffer = buffer.slice(boundary.index + boundary[0].length);
        const data = sseData(block)
          .replace(/^\uFEFF/, "")
          .replace(/\u001e$/, "")
          .trim();
        if (data) {
          onEvent(data);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export function createF1LiveClient(
  options: F1LiveClientOptions = {},
): F1LiveClient {
  const baseUrl = (options.baseUrl ?? F1_LIVE_BASE_URL).replace(/\/$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;
  const topics = options.topics ?? F1_LIVE_TOPICS;
  const sessionInfoTtlMs = options.sessionInfoTtlMs ?? 30_000;

  let sessionInfoCache: {
    value: RawSessionInfo | null;
    expiresAt: number;
  } | null = null;

  async function fetchSessionInfo(): Promise<RawSessionInfo | null> {
    if (sessionInfoCache && sessionInfoCache.expiresAt > Date.now()) {
      return sessionInfoCache.value;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
      const response = await fetchImpl(`${baseUrl}/static/SessionInfo.json`, {
        headers: { ...requestHeaders(), Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) {
        return null;
      }
      const parsed = rawSessionInfoSchema.safeParse(
        JSON.parse((await response.text()).replace(/^\uFEFF/, "")),
      );
      const value = parsed.success ? parsed.data : null;
      sessionInfoCache = { value, expiresAt: Date.now() + sessionInfoTtlMs };
      return value;
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  function connect(handlers: {
    onTopic: (topic: string, data: unknown, timestamp: string | null) => void;
    onStatus?: (status: "connecting" | "connected" | "disconnected") => void;
  }): () => void {
    let stopped = false;
    let attempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let activeController: AbortController | null = null;

    const scheduleReconnect = () => {
      if (stopped) {
        return;
      }
      const delay = Math.min(1_000 * 2 ** attempt, 15_000);
      attempt += 1;
      reconnectTimer = setTimeout(() => {
        void run();
      }, delay);
    };

    async function run(): Promise<void> {
      if (stopped) {
        return;
      }

      handlers.onStatus?.("connecting");
      const controller = new AbortController();
      activeController = controller;
      let fallbackSubscribe: ReturnType<typeof setTimeout> | null = null;

      try {
        const negotiateResponse = await fetchImpl(
          `${baseUrl}/signalrcore/negotiate?negotiateVersion=1`,
          {
            method: "POST",
            headers: requestHeaders(),
            signal: controller.signal,
          },
        );
        if (!negotiateResponse.ok) {
          throw new Error(`Negotiate failed with ${negotiateResponse.status}`);
        }

        const negotiate = negotiateSchema.safeParse(
          await negotiateResponse.json(),
        );
        if (!negotiate.success) {
          throw new Error("Unexpected negotiate response");
        }

        let cookies = getCookies(negotiateResponse.headers);
        const connectUrl = `${baseUrl}/signalrcore?id=${encodeURIComponent(
          negotiate.data.connectionToken,
        )}`;

        const connectResponse = await fetchImpl(connectUrl, {
          headers: {
            ...requestHeaders(),
            Accept: "text/event-stream",
            ...(cookies ? { Cookie: cookies } : {}),
          },
          signal: controller.signal,
        });
        if (!connectResponse.ok || !connectResponse.body) {
          throw new Error(`Connect failed with ${connectResponse.status}`);
        }

        const connectCookies = getCookies(connectResponse.headers);
        if (connectCookies) {
          cookies = connectCookies;
        }

        const send = async (payload: unknown): Promise<void> => {
          const response = await fetchImpl(connectUrl, {
            method: "POST",
            headers: {
              ...requestHeaders(),
              "Content-Type": "text/plain;charset=UTF-8",
              ...(cookies ? { Cookie: cookies } : {}),
            },
            body: `${JSON.stringify(payload)}\u001e`,
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error(`Send failed with ${response.status}`);
          }
        };

        await send({ protocol: "json", version: 1 });
        handlers.onStatus?.("connected");
        attempt = 0;

        let subscribed = false;
        const subscribe = async (): Promise<void> => {
          if (subscribed) {
            return;
          }
          subscribed = true;
          await send({
            type: 1,
            target: "Subscribe",
            arguments: [topics],
          });
        };

        fallbackSubscribe = setTimeout(() => {
          void subscribe().catch(() => {
            controller.abort();
          });
        }, 1_500);

        await readEventStream(
          connectResponse.body,
          (data) => {
            void subscribe().catch(() => {
              controller.abort();
            });

            let payload: unknown;
            try {
              payload = JSON.parse(data);
            } catch {
              return;
            }
            const message = signalrMessageSchema.safeParse(payload);
            if (!message.success) {
              return;
            }
            if (
              message.data.type === 1 &&
              message.data.target === "feed" &&
              message.data.arguments?.[0] !== undefined
            ) {
              const [topic, topicData, timestamp] = message.data.arguments;
              if (typeof topic === "string") {
                handlers.onTopic(
                  topic,
                  topicData,
                  typeof timestamp === "string" ? timestamp : null,
                );
              }
            }
          },
          controller.signal,
        );
      } catch {
        if (!stopped && !controller.signal.aborted) {
          handlers.onStatus?.("disconnected");
        }
      } finally {
        if (fallbackSubscribe) {
          clearTimeout(fallbackSubscribe);
        }
        if (!stopped) {
          handlers.onStatus?.("disconnected");
          scheduleReconnect();
        }
      }
    }

    void run();

    return () => {
      stopped = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      activeController?.abort();
    };
  }

  return { getSessionInfo: fetchSessionInfo, connect };
}
