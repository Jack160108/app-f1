export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export type HttpErrorKind = "timeout" | "network" | "http" | "parse";

export interface HttpErrorDetails {
  url: string;
  status?: number;
  body?: string;
  cause?: unknown;
}

export class HttpError extends Error {
  readonly kind: HttpErrorKind;
  readonly url: string;
  readonly status: number | undefined;
  readonly body: string | undefined;
  readonly cause: unknown;

  constructor(kind: HttpErrorKind, message: string, details: HttpErrorDetails) {
    super(message);
    this.name = "HttpError";
    this.kind = kind;
    this.url = details.url;
    this.status = details.status;
    this.body = details.body;
    this.cause = details.cause;
  }
}

export interface HttpRequestOptions {
  headers?: Record<string, string>;
  beforeRequest?: () => Promise<void>;
}

export interface HttpClient {
  getJson(url: string, options?: HttpRequestOptions): Promise<unknown>;
}

export interface HttpClientOptions {
  fetch?: FetchLike;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  maxRetryAfterMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_BASE_DELAY_MS = 500;
const DEFAULT_MAX_DELAY_MS = 8_000;
const DEFAULT_MAX_RETRY_AFTER_MS = 60_000;
const MAX_ERROR_BODY_LENGTH = 512;

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

function parseRetryAfter(
  value: string | null,
  nowMs: number,
): number | undefined {
  if (value === null) {
    return undefined;
  }

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }

  const timestamp = Date.parse(value);
  if (!Number.isNaN(timestamp)) {
    return Math.max(0, timestamp - nowMs);
  }

  return undefined;
}

function parseRetryAfterFromBody(
  body: string | undefined,
  nowMs: number,
): number | undefined {
  if (body === undefined) {
    return undefined;
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return undefined;
  }

  if (typeof payload !== "object" || payload === null) {
    return undefined;
  }

  const value = (payload as Record<string, unknown>).retry_after;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value * 1000;
  }
  if (typeof value === "string") {
    return parseRetryAfter(value, nowMs);
  }

  return undefined;
}

async function readErrorBody(response: Response): Promise<string | undefined> {
  try {
    const text = await response.text();
    return text.length > 0 ? text.slice(0, MAX_ERROR_BODY_LENGTH) : undefined;
  } catch {
    return undefined;
  }
}

function assertNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(
      `${name} must be a finite number greater than or equal to 0`,
    );
  }
}

export function createHttpClient(options: HttpClientOptions = {}): HttpClient {
  const fetchImpl: FetchLike =
    options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
  const maxDelayMs = options.maxDelayMs ?? DEFAULT_MAX_DELAY_MS;
  const maxRetryAfterMs = options.maxRetryAfterMs ?? DEFAULT_MAX_RETRY_AFTER_MS;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;
  const now = options.now ?? Date.now;

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError("timeoutMs must be a finite number greater than 0");
  }
  if (!Number.isInteger(maxRetries) || maxRetries < 0) {
    throw new RangeError(
      "maxRetries must be an integer greater than or equal to 0",
    );
  }
  assertNonNegative(baseDelayMs, "baseDelayMs");
  assertNonNegative(maxDelayMs, "maxDelayMs");
  assertNonNegative(maxRetryAfterMs, "maxRetryAfterMs");

  function backoffDelay(attempt: number, retryAfterMs?: number): number {
    if (retryAfterMs !== undefined) {
      return Math.min(retryAfterMs, maxRetryAfterMs);
    }
    const exponential = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
    const jitter = random() * baseDelayMs;
    return Math.min(maxDelayMs, Math.round(exponential + jitter));
  }

  async function getJson(
    url: string,
    requestOptions: HttpRequestOptions = {},
  ): Promise<unknown> {
    for (let attempt = 0; ; attempt += 1) {
      if (requestOptions.beforeRequest !== undefined) {
        await requestOptions.beforeRequest();
      }

      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      let response: Response;
      try {
        response = await fetchImpl(url, {
          method: "GET",
          headers: requestOptions.headers,
          signal: controller.signal,
        });
      } catch (error) {
        if (timedOut) {
          if (attempt < maxRetries) {
            await sleep(backoffDelay(attempt));
            continue;
          }
          throw new HttpError(
            "timeout",
            `Request to ${url} timed out after ${timeoutMs}ms`,
            {
              url,
              cause: error,
            },
          );
        }
        if (attempt < maxRetries) {
          await sleep(backoffDelay(attempt));
          continue;
        }
        throw new HttpError("network", `Request to ${url} failed`, {
          url,
          cause: error,
        });
      } finally {
        clearTimeout(timer);
      }

      if (!response.ok) {
        const body = await readErrorBody(response);
        if (isRetryableStatus(response.status) && attempt < maxRetries) {
          const retryAfterMs =
            parseRetryAfter(response.headers.get("retry-after"), now()) ??
            parseRetryAfterFromBody(body, now());
          await sleep(backoffDelay(attempt, retryAfterMs));
          continue;
        }
        throw new HttpError(
          "http",
          `Request to ${url} failed with HTTP ${response.status}`,
          {
            url,
            status: response.status,
            body,
          },
        );
      }

      try {
        return await response.json();
      } catch (error) {
        throw new HttpError("parse", `Response from ${url} is not valid JSON`, {
          url,
          cause: error,
        });
      }
    }
  }

  return { getJson };
}
