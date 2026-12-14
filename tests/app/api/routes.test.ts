import { describe, expect, it, vi } from "vitest";

import {
  createRaceRoute,
  createRaceTimingRoute,
  createScheduleRoute,
  createSeasonsRoute,
  createStandingsRoute,
  type RaceRouteContext,
  type SeasonRouteContext,
} from "@/app/api/_lib/routes";
import {
  SEASONS_CACHE_CONTROL,
  cacheControlForSeason,
} from "@/app/api/_lib/cache-control";
import type {
  ConstructorStanding,
  DriverStanding,
  PitStop,
  QualifyingResult,
  Race,
  RaceResult,
  SprintResult,
} from "@/domain";
import type { HistoricalProvider } from "@/providers";

const driver = {
  id: "max_verstappen",
  code: "VER",
  firstName: "Max",
  lastName: "Verstappen",
  nationality: "Dutch",
  dateOfBirth: "1997-09-30",
};

const constructor = {
  id: "red_bull",
  name: "Red Bull",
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

const result: RaceResult = {
  position: 1,
  positionText: "1",
  driver,
  constructor,
  grid: 1,
  laps: 57,
  status: "Finished",
  points: 25,
  time: { time: "1:33:56.736", millis: 5_636_736 },
  fastestLap: {
    rank: 6,
    lap: 44,
    time: { time: "1:36.236", millis: null },
  },
};

const qualifying: QualifyingResult = {
  position: 1,
  driver,
  constructor,
  q1: "1:31.295",
  q2: "1:30.503",
  q3: "1:29.708",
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

const pitStop: PitStop = {
  driverId: "max_verstappen",
  lap: 14,
  stopNumber: 1,
  time: "18:18:56",
  durationSeconds: 25.885,
};

function createFakeProvider(
  overrides: Partial<HistoricalProvider> = {},
): HistoricalProvider {
  return {
    getSeasons: async () => [{ year: 2023 }],
    getSchedule: async () => [race],
    getRaceResults: async () => [result],
    getQualifyingResults: async () => [qualifying],
    getSprintResults: async () => [],
    getLapTimes: async () => [],
    getPitStops: async () => [pitStop],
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

function seasonContext(season: string): SeasonRouteContext {
  return { params: Promise.resolve({ season }) };
}

function raceContext(season: string, round: string): RaceRouteContext {
  return { params: Promise.resolve({ season, round }) };
}

const request = new Request("https://pitwall.test/api");

describe("GET /api/seasons", () => {
  it("returns domain-validated seasons with cache headers", async () => {
    const provider = createFakeProvider();
    const route = createSeasonsRoute(() => provider);

    const response = await route();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe(SEASONS_CACHE_CONTROL);
    await expect(response.json()).resolves.toEqual({
      seasons: [{ year: 2023 }],
    });
  });

  it("returns 502 when the provider fails", async () => {
    const route = createSeasonsRoute(() =>
      createFakeProvider({
        getSeasons: async () => {
          throw new Error("upstream down");
        },
      }),
    );

    const response = await route();

    expect(response.status).toBe(502);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "upstream_error",
        message: "Unable to load data from the upstream provider",
      },
    });
  });

  it("returns 502 when provider data does not satisfy the domain", async () => {
    const route = createSeasonsRoute(() =>
      createFakeProvider({ getSeasons: async () => [{ year: 1800 }] }),
    );

    const response = await route();

    expect(response.status).toBe(502);
  });
});

describe("GET /api/seasons/[season]/schedule", () => {
  it("returns the schedule with completed-season cache headers", async () => {
    const provider = createFakeProvider();
    const route = createScheduleRoute(() => provider);

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      cacheControlForSeason(2023),
    );
    await expect(response.json()).resolves.toEqual({
      season: 2023,
      races: [race],
    });
  });

  it("uses short cache headers for the active season", async () => {
    const currentSeason = new Date().getUTCFullYear();
    const route = createScheduleRoute(() =>
      createFakeProvider({ getSchedule: async () => [race] }),
    );

    const response = await route(request, seasonContext(String(currentSeason)));

    expect(response.headers.get("cache-control")).toBe(
      cacheControlForSeason(currentSeason),
    );
    expect(cacheControlForSeason(currentSeason)).not.toBe(
      cacheControlForSeason(1950),
    );
  });

  it("rejects invalid seasons with 400", async () => {
    const getSchedule = vi.fn<HistoricalProvider["getSchedule"]>(async () => [
      race,
    ]);
    const route = createScheduleRoute(() =>
      createFakeProvider({ getSchedule }),
    );

    for (const season of ["abc", "23", "1949", "2023.5"]) {
      const response = await route(request, seasonContext(season));
      expect(response.status).toBe(400);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe("invalid_season");
    }
    expect(getSchedule).not.toHaveBeenCalled();
  });

  it("returns 404 when the season has no schedule", async () => {
    const route = createScheduleRoute(() =>
      createFakeProvider({ getSchedule: async () => [] }),
    );

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "season_not_found",
        message: "No schedule found for season 2023",
      },
    });
  });

  it("returns 502 when the schedule lookup fails", async () => {
    const route = createScheduleRoute(() =>
      createFakeProvider({
        getSchedule: async () => {
          throw new Error("upstream down");
        },
      }),
    );

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(502);
  });
});

describe("GET /api/seasons/[season]/races/[round]", () => {
  it("returns the race, results, qualifying and sprint data", async () => {
    const sprint: SprintResult[] = [
      {
        ...result,
        position: 2,
        points: 7,
        time: null,
      },
    ];
    const route = createRaceRoute(() =>
      createFakeProvider({ getSprintResults: async () => sprint }),
    );

    const response = await route(request, raceContext("2023", "1"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      cacheControlForSeason(2023),
    );
    await expect(response.json()).resolves.toEqual({
      race,
      results: [result],
      qualifying: [qualifying],
      sprint,
    });
  });

  it("returns empty qualifying and sprint arrays when they are missing", async () => {
    const route = createRaceRoute(() =>
      createFakeProvider({
        getQualifyingResults: async () => [],
        getSprintResults: async () => [],
      }),
    );

    const response = await route(request, raceContext("2023", "1"));

    await expect(response.json()).resolves.toMatchObject({
      qualifying: [],
      sprint: [],
    });
  });

  it("returns 404 when the round is not in the schedule", async () => {
    const getRaceResults = vi.fn<HistoricalProvider["getRaceResults"]>(
      async () => [result],
    );
    const route = createRaceRoute(() => createFakeProvider({ getRaceResults }));

    const response = await route(request, raceContext("2023", "2"));

    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("race_not_found");
    expect(getRaceResults).not.toHaveBeenCalled();
  });

  it("rejects invalid seasons and rounds with 400", async () => {
    const getSchedule = vi.fn<HistoricalProvider["getSchedule"]>(async () => [
      race,
    ]);
    const route = createRaceRoute(() => createFakeProvider({ getSchedule }));

    for (const [season, round, code] of [
      ["1949", "1", "invalid_season"],
      ["2023", "0", "invalid_round"],
      ["2023", "abc", "invalid_round"],
    ] as const) {
      const response = await route(request, raceContext(season, round));
      expect(response.status).toBe(400);
      const body = (await response.json()) as { error: { code: string } };
      expect(body.error.code).toBe(code);
    }
    expect(getSchedule).not.toHaveBeenCalled();
  });

  it("returns 502 when a race sub-resource fails", async () => {
    const route = createRaceRoute(() =>
      createFakeProvider({
        getRaceResults: async () => {
          throw new Error("upstream down");
        },
      }),
    );

    const response = await route(request, raceContext("2023", "1"));

    expect(response.status).toBe(502);
  });
});

describe("GET /api/seasons/[season]/races/[round]/timing", () => {
  it("returns pit stops", async () => {
    const route = createRaceTimingRoute(() => createFakeProvider());

    const response = await route(request, raceContext("2023", "1"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      cacheControlForSeason(2023),
    );
    await expect(response.json()).resolves.toEqual({
      season: 2023,
      round: 1,
      pitStops: [pitStop],
    });
  });

  it("rejects invalid rounds with 400", async () => {
    const getPitStops = vi.fn<HistoricalProvider["getPitStops"]>(async () => [
      pitStop,
    ]);
    const route = createRaceTimingRoute(() =>
      createFakeProvider({ getPitStops }),
    );

    const response = await route(request, raceContext("2023", "0"));

    expect(response.status).toBe(400);
    expect(getPitStops).not.toHaveBeenCalled();
  });
});

describe("GET /api/seasons/[season]/standings", () => {
  it("returns driver and constructor standings", async () => {
    const route = createStandingsRoute(() => createFakeProvider());

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      cacheControlForSeason(2023),
    );
    await expect(response.json()).resolves.toEqual({
      season: 2023,
      drivers: [driverStanding],
      constructors: [constructorStanding],
    });
  });

  it("supports standings after a specific round", async () => {
    const getDriverStandings = vi.fn<HistoricalProvider["getDriverStandings"]>(
      async () => [driverStanding],
    );
    const route = createStandingsRoute(() =>
      createFakeProvider({ getDriverStandings }),
    );

    const response = await route(
      new Request("https://pitwall.test/api/seasons/2023/standings?round=5"),
      seasonContext("2023"),
    );

    expect(response.status).toBe(200);
    expect(getDriverStandings).toHaveBeenCalledWith(2023, 5);
  });

  it("keeps pre-1958 seasons without constructor standings", async () => {
    const route = createStandingsRoute(() =>
      createFakeProvider({ getConstructorStandings: async () => [] }),
    );

    const response = await route(request, seasonContext("1950"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      season: 1950,
      drivers: [driverStanding],
      constructors: [],
    });
  });

  it("returns 404 when both standings are empty", async () => {
    const route = createStandingsRoute(() =>
      createFakeProvider({
        getDriverStandings: async () => [],
        getConstructorStandings: async () => [],
      }),
    );

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(404);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("season_not_found");
  });

  it("rejects invalid seasons with 400", async () => {
    const getDriverStandings = vi.fn<HistoricalProvider["getDriverStandings"]>(
      async () => [driverStanding],
    );
    const route = createStandingsRoute(() =>
      createFakeProvider({ getDriverStandings }),
    );

    const response = await route(request, seasonContext("1949"));

    expect(response.status).toBe(400);
    expect(getDriverStandings).not.toHaveBeenCalled();
  });

  it("returns 502 when the standings lookup fails", async () => {
    const route = createStandingsRoute(() =>
      createFakeProvider({
        getDriverStandings: async () => {
          throw new Error("upstream down");
        },
      }),
    );

    const response = await route(request, seasonContext("2023"));

    expect(response.status).toBe(502);
  });
});
