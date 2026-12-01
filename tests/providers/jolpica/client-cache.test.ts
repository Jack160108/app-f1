import { describe, expect, it, vi } from "vitest";

import { createMemoryCache, type Cache } from "@/lib/cache";
import { createCacheTtlPolicy, type CacheTtlPolicy } from "@/lib/cache-ttl";
import { createHttpClient } from "@/lib/http";
import { createJolpicaClient } from "@/providers/jolpica/client";

import {
  createFetchStub,
  createJsonResponse,
  loadFixture,
} from "../../helpers/http";

const JUNE_2026 = Date.UTC(2026, 5, 1);
const JOLPICA_ORIGIN = "https://api.jolpi.ca";
const SCHEDULE_2023_URL = "/ergast/f1/2023/races/?limit=100&offset=0";
const SCHEDULE_2026_URL = "/ergast/f1/2026/races/?limit=100&offset=0";
const SCHEDULE_1950_URL = "/ergast/f1/1950/races/?limit=100&offset=0";

function createFixtureRoutes(): Record<string, unknown> {
  return {
    [SCHEDULE_2023_URL]: loadFixture("jolpica", "schedule-2023.json"),
    [SCHEDULE_2026_URL]: loadFixture("jolpica", "schedule-2023.json"),
    [SCHEDULE_1950_URL]: loadFixture("jolpica", "schedule-1950.json"),
  };
}

interface ClientOverrides {
  cache?: Cache | null;
  cacheTtl?: CacheTtlPolicy;
  rateLimiter?: { acquire: () => Promise<void> };
}

function createClient(
  routes: Record<string, unknown>,
  overrides: ClientOverrides = {},
) {
  const stub = createFetchStub((url) => {
    const parsed = new URL(url);
    const key = `${parsed.pathname}${parsed.search}`;
    const fixture = routes[key];
    if (fixture === undefined) {
      throw new Error(`Unexpected fetch URL: ${url}`);
    }
    return createJsonResponse(fixture);
  });
  const client = createJolpicaClient({
    http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
    rateLimiter: overrides.rateLimiter ?? {
      acquire: async () => undefined,
    },
    cache: overrides.cache,
    cacheTtl: overrides.cacheTtl,
  });
  return { client, stub };
}

function createFakeClock(start = JUNE_2026) {
  let current = start;
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms;
    },
  };
}

describe("Jolpica client cache", () => {
  it("serves two identical consecutive calls with a single HTTP request", async () => {
    const { client, stub } = createClient(createFixtureRoutes());

    const first = await client.getSchedule(2023);
    const second = await client.getSchedule(2023);

    expect(stub.calls).toHaveLength(1);
    expect(second).toEqual(first);
    expect(first).toHaveLength(22);
  });

  it("keeps distinct requests in separate cache entries", async () => {
    const { client, stub } = createClient(createFixtureRoutes());

    await client.getSchedule(2023);
    await client.getSchedule(1950);
    await client.getSchedule(2023);

    expect(stub.calls).toHaveLength(2);
  });

  it("refetches after the cached entry expires", async () => {
    const clock = createFakeClock();
    const cache = createMemoryCache({ now: clock.now });
    const cacheTtl = createCacheTtlPolicy({
      now: clock.now,
      completedSeasonTtlMs: 1_000,
    });
    const { client, stub } = createClient(createFixtureRoutes(), {
      cache,
      cacheTtl,
    });

    await client.getSchedule(2023);
    clock.advance(999);
    await client.getSchedule(2023);
    expect(stub.calls).toHaveLength(1);

    clock.advance(1);
    await client.getSchedule(2023);
    expect(stub.calls).toHaveLength(2);
  });

  it("applies the season-based TTL policy", async () => {
    const set = vi.fn<
      (key: string, value: unknown, ttlMs: number) => Promise<void>
    >(async () => undefined);
    const cache: Cache = {
      get: async () => ({ hit: false }),
      set,
      delete: async () => undefined,
      clear: async () => undefined,
    };
    const cacheTtl = createCacheTtlPolicy({
      now: () => JUNE_2026,
      completedSeasonTtlMs: 111,
      activeSeasonTtlMs: 222,
    });
    const { client } = createClient(createFixtureRoutes(), { cache, cacheTtl });

    await client.getSchedule(2023);
    await client.getSchedule(2026);

    expect(set).toHaveBeenNthCalledWith(
      1,
      `${JOLPICA_ORIGIN}${SCHEDULE_2023_URL}`,
      expect.anything(),
      111,
    );
    expect(set).toHaveBeenNthCalledWith(
      2,
      `${JOLPICA_ORIGIN}${SCHEDULE_2026_URL}`,
      expect.anything(),
      222,
    );
  });

  it("does not call the rate limiter on a cache hit", async () => {
    const acquire = vi.fn(async () => undefined);
    const { client, stub } = createClient(createFixtureRoutes(), {
      rateLimiter: { acquire },
    });

    await client.getSchedule(2023);
    await client.getSchedule(2023);

    expect(stub.calls).toHaveLength(1);
    expect(acquire).toHaveBeenCalledTimes(1);
  });

  it("bypasses a cached value that no longer matches the schema", async () => {
    const set = vi.fn<
      (key: string, value: unknown, ttlMs: number) => Promise<void>
    >(async () => undefined);
    const remove = vi.fn<(key: string) => Promise<void>>(async () => undefined);
    const cache: Cache = {
      get: async () => ({ hit: true, value: {} }),
      set,
      delete: remove,
      clear: async () => undefined,
    };
    const { client, stub } = createClient(createFixtureRoutes(), { cache });

    const races = await client.getSchedule(2023);

    expect(races).toHaveLength(22);
    expect(stub.calls).toHaveLength(1);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(set).toHaveBeenCalledTimes(1);
  });

  it("falls back to the network when the cache read fails", async () => {
    const cache: Cache = {
      get: async () => {
        throw new Error("cache unavailable");
      },
      set: async () => undefined,
      delete: async () => undefined,
      clear: async () => undefined,
    };
    const { client, stub } = createClient(createFixtureRoutes(), { cache });

    await expect(client.getSchedule(2023)).resolves.toHaveLength(22);
    expect(stub.calls).toHaveLength(1);
  });

  it("can disable caching explicitly", async () => {
    const { client, stub } = createClient(createFixtureRoutes(), {
      cache: null,
    });

    await client.getSchedule(2023);
    await client.getSchedule(2023);

    expect(stub.calls).toHaveLength(2);
  });
});
