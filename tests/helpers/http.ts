import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { FetchLike } from "@/lib/http";

export function loadFixture(...segments: string[]): unknown {
  const filePath = join(process.cwd(), "tests", "fixtures", ...segments);
  return JSON.parse(readFileSync(filePath, "utf8")) as unknown;
}

export interface StubResponseOptions {
  status?: number;
  headers?: Record<string, string>;
}

export function createJsonResponse(
  body: unknown,
  options: StubResponseOptions = {},
): Response {
  const status = options.status ?? 200;
  const headerEntries = Object.entries(options.headers ?? {}).map(
    ([name, value]) => [name.toLowerCase(), value] as const,
  );

  const headers = {
    get: (name: string): string | null => {
      const entry = headerEntries.find(([key]) => key === name.toLowerCase());
      return entry === undefined ? null : entry[1];
    },
  } as Headers;

  return {
    ok: status >= 200 && status < 300,
    status,
    headers,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

export interface FetchCall {
  url: string;
  init: RequestInit | undefined;
}

export type FetchHandler = (
  url: string,
  init: RequestInit | undefined,
  callIndex: number,
) => Response | Promise<Response>;

export interface FetchStub {
  fetch: FetchLike;
  calls: FetchCall[];
}

export function createFetchStub(handler: FetchHandler): FetchStub {
  const calls: FetchCall[] = [];
  const fetch: FetchLike = (url, init) => {
    calls.push({ url, init });
    return Promise.resolve(handler(url, init, calls.length - 1));
  };
  return { fetch, calls };
}
