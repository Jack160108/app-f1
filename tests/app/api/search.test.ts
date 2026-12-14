import { describe, expect, it, vi } from "vitest";

import { SEARCH_CACHE_CONTROL } from "@/app/api/_lib/cache-control";
import { createSearchRoute } from "@/app/api/_lib/routes";
import type { ConstructorStanding, DriverStanding, Race } from "@/domain";
import type { HistoricalProvider } from "@/providers";

const driver = {
  id: "max_verstappen",
  number: 1,
  code: "VER",
  firstName: "Max",
  lastName: "Verstappen",
  nationality: "Dutch",
};

const constructor = {
  id: "red_bull",
  name: "Red Bull Racing",
  nationality: "Austrian",
};

const race: Race = {
  season: 2023,
  round: 1,
  name: "Bahrain Grand Prix",
  circuit: {
    id: "bahrain",
    name: "Bahrain International Circuit",
    locality: "Sakhir",
    country: "Bahrain",
  },
  date: "2023-03-05",
  time: "15:00:00Z",
};

const driverStanding: DriverStanding = {
  position: 1,
  points: 575,
  wins: 19,
  driver,
  constructors: [constructor],
};

const constructorStanding: ConstructorStanding = {
  position: 1,
  points: 860,
  wins: 21,
  constructor,
};

function createFakeProvider(
  overrides: Partial<HistoricalProvider> = {},
): HistoricalProvider {
  return {
    getSeasons: async () => [{ year: 2023 }, { year: 2022 }],
    getSchedule: async () => [race],
    getRaceResults: async () => [],
    getQualifyingResults: async () => [],
    getSprintResults: async () => [],
    getLapTimes: async () => [],
    getPitStops: async () => [],
    getDriverStandings: async () => [driverStanding],
    getConstructorStandings: async () => [constructorStanding],
    getDriverSeasonResults: async () => [],
    getDriverSeasonQualifying: async () => [],
    getConstructorSeasonResults: async () => [],
    getSeasonProgression: async () => ({
      season: 2023,
      totalRounds: 1,
      drivers: [
        {
          driver,
          constructor,
          progression: [{ round: 1, position: 1, totalPoints: 25 }],
        },
      ],
      constructors: [
        {
          constructor,
          progression: [{ round: 1, position: 1, totalPoints: 43 }],
        },
      ],
    }),
    getCircuitHistory: async () => null,
    getDriverCareer: async () => null,
    ...overrides,
  };
}

function searchRequest(query?: string): Request {
  const url = new URL("https://pitwall.test/api/search");
  if (query !== undefined) {
    url.searchParams.set("q", query);
  }
  return new Request(url);
}

describe("GET /api/search", () => {
  it("returns an empty result set for a blank query without hitting the provider", async () => {
    const getSeasons = vi.fn<HistoricalProvider["getSeasons"]>(async () => [
      { year: 2023 },
    ]);
    const route = createSearchRoute(() => createFakeProvider({ getSeasons }));

    for (const request of [searchRequest(), searchRequest("   ")]) {
      const response = await route(request);
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe(SEARCH_CACHE_CONTROL);
      await expect(response.json()).resolves.toEqual({
        query: "",
        season: null,
        results: [],
      });
    }
    expect(getSeasons).not.toHaveBeenCalled();
  });

  it("returns mixed normalized results for the latest season", async () => {
    const route = createSearchRoute(() => createFakeProvider());

    const response = await route(searchRequest("ver"));

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      query: string;
      season: number;
      results: Array<{ type: string; id: string; label: string; href: string }>;
    };
    expect(body.query).toBe("ver");
    expect(body.season).toBe(2023);
    expect(body.results[0]).toMatchObject({
      type: "driver",
      id: "max_verstappen",
      label: "Max Verstappen",
      href: "/seasons/2023/drivers/max_verstappen",
    });
  });

  it("finds teams, races and seasons", async () => {
    const route = createSearchRoute(() => createFakeProvider());

    const team = (await (await route(searchRequest("red bull"))).json()) as {
      results: Array<{ type: string; id: string }>;
    };
    expect(team.results[0]).toMatchObject({
      type: "constructor",
      id: "red_bull",
    });

    const calendar = (await (await route(searchRequest("bahrain"))).json()) as {
      results: Array<{ type: string; href: string }>;
    };
    expect(calendar.results[0]).toMatchObject({
      type: "race",
      href: "/seasons/2023/races/1",
    });

    const season = (await (await route(searchRequest("2022"))).json()) as {
      results: Array<{ type: string; id: string }>;
    };
    expect(season.results[0]).toMatchObject({ type: "season", id: "2022" });
  });

  it("returns an empty list when nothing matches", async () => {
    const route = createSearchRoute(() => createFakeProvider());

    const response = await route(searchRequest("williams"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      query: "williams",
      season: 2023,
      results: [],
    });
  });

  it("rejects queries that are too long with 400", async () => {
    const getSeasons = vi.fn<HistoricalProvider["getSeasons"]>(async () => [
      { year: 2023 },
    ]);
    const route = createSearchRoute(() => createFakeProvider({ getSeasons }));

    const response = await route(searchRequest("a".repeat(81)));

    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_query");
    expect(getSeasons).not.toHaveBeenCalled();
  });

  it("returns 502 when the provider fails", async () => {
    const route = createSearchRoute(() =>
      createFakeProvider({
        getSeasons: async () => {
          throw new Error("upstream down");
        },
      }),
    );

    const response = await route(searchRequest("ver"));

    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
