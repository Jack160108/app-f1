import { describe, expect, it } from "vitest";

import { createMemoryCache } from "@/lib/cache";
import { createHttpClient } from "@/lib/http";
import {
  createHistoricalProvider,
  getHistoricalProvider,
  type HistoricalProvider,
} from "@/providers";

import {
  createFetchStub,
  createJsonResponse,
  loadFixture,
} from "../helpers/http";

const SCHEDULE_2023 = "/ergast/f1/2023/races/?limit=100&offset=0";

describe("historical provider factory", () => {
  it("wires the injected HTTP client and cache", async () => {
    const stub = createFetchStub((url) => {
      const parsed = new URL(url);
      if (`${parsed.pathname}${parsed.search}` !== SCHEDULE_2023) {
        throw new Error(`Unexpected fetch URL: ${url}`);
      }
      return createJsonResponse(loadFixture("jolpica", "schedule-2023.json"));
    });
    const provider = createHistoricalProvider({
      http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
      cache: createMemoryCache(),
    });

    const races = await provider.getSchedule(2023);

    expect(races).toHaveLength(22);
    expect(stub.calls).toHaveLength(1);
  });

  it("returns a single default provider instance", () => {
    const first: HistoricalProvider = getHistoricalProvider();
    const second: HistoricalProvider = getHistoricalProvider();

    expect(second).toBe(first);
    expect(typeof first.getSeasons).toBe("function");
    expect(typeof first.getConstructorStandings).toBe("function");
  });
});
