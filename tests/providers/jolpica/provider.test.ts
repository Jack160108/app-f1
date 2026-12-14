import { describe, expect, it } from "vitest";

import {
  CircuitHistory,
  constructorSeasonResultSchema,
  constructorStandingSchema,
  driverCareerSchema,
  driverSeasonQualifyingSchema,
  driverSeasonResultSchema,
  driverStandingSchema,
  qualifyingResultSchema,
  raceResultSchema,
  raceSchema,
  seasonSchema,
  sprintResultSchema,
  type ConstructorSeasonResult,
  type ConstructorStanding,
  type DriverCareer,
  type DriverSeasonQualifying,
  type DriverSeasonResult,
  type DriverStanding,
  type QualifyingResult,
  type Race,
  type RaceResult,
  type Season,
  type SprintResult,
} from "@/domain";
import { createMemoryCache } from "@/lib/cache";
import { createHttpClient } from "@/lib/http";
import { createJolpicaClient } from "@/providers/jolpica/client";
import { createJolpicaProvider } from "@/providers/jolpica/provider";

import {
  createFetchStub,
  createJsonResponse,
  loadFixture,
} from "../../helpers/http";

const SEASONS_ROUTES = {
  "/ergast/f1/seasons/?limit=30&offset=0": loadFixture(
    "jolpica",
    "seasons-page-1.json",
  ),
  "/ergast/f1/seasons/?limit=30&offset=30": loadFixture(
    "jolpica",
    "seasons-page-2.json",
  ),
  "/ergast/f1/seasons/?limit=30&offset=60": loadFixture(
    "jolpica",
    "seasons-page-3.json",
  ),
};

const SCHEDULE_ROUTES = {
  "/ergast/f1/2023/races/?limit=100&offset=0": loadFixture(
    "jolpica",
    "schedule-2023.json",
  ),
  "/ergast/f1/1950/races/?limit=100&offset=0": loadFixture(
    "jolpica",
    "schedule-1950.json",
  ),
};

const RESULTS_ROUTES = {
  "/ergast/f1/2023/1/results/?limit=100&offset=0": loadFixture(
    "jolpica",
    "race-results-2023-01.json",
  ),
  "/ergast/f1/1950/1/results/?limit=100&offset=0": loadFixture(
    "jolpica",
    "race-results-1950-01.json",
  ),
};

const QUALIFYING_ROUTES = {
  "/ergast/f1/2023/1/qualifying/?limit=100&offset=0": loadFixture(
    "jolpica",
    "qualifying-2023-01.json",
  ),
  "/ergast/f1/1950/1/qualifying/?limit=100&offset=0": loadFixture(
    "jolpica",
    "qualifying-1950-01.json",
  ),
};

const SPRINT_ROUTES = {
  "/ergast/f1/2023/4/sprint/?limit=100&offset=0": loadFixture(
    "jolpica",
    "sprint-2023-04.json",
  ),
};

const DRIVER_STANDINGS_ROUTES = {
  "/ergast/f1/2023/driverstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "driver-standings-2023.json",
  ),
  "/ergast/f1/2023/22/driverstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "driver-standings-2023.json",
  ),
  "/ergast/f1/1950/driverstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "driver-standings-1950.json",
  ),
};

const CONSTRUCTOR_STANDINGS_ROUTES = {
  "/ergast/f1/2023/constructorstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "constructor-standings-2023.json",
  ),
  "/ergast/f1/2023/22/constructorstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "constructor-standings-2023.json",
  ),
  "/ergast/f1/1950/constructorstandings/?limit=100&offset=0": loadFixture(
    "jolpica",
    "constructor-standings-1950.json",
  ),
};

const DRIVER_RESULTS_ROUTES = {
  "/ergast/f1/2023/drivers/max_verstappen/results/?limit=100&offset=0":
    loadFixture("jolpica", "driver-results-2023-verstappen.json"),
};

const CIRCUIT_WINNERS_ROUTES = {
  "/ergast/f1/circuits/bahrain/results/1/?limit=100&offset=0": loadFixture(
    "jolpica",
    "circuit-winners-bahrain.json",
  ),
};

const CIRCUIT_POLES_ROUTES = {
  "/ergast/f1/circuits/bahrain/qualifying/1/?limit=100&offset=0": loadFixture(
    "jolpica",
    "circuit-poles-bahrain.json",
  ),
};

const DRIVER_CAREER_RESULTS_ROUTES = {
  "/ergast/f1/drivers/kubica/results/?limit=100&offset=0": loadFixture(
    "jolpica",
    "driver-career-results-kubica.json",
  ),
};

const DRIVER_CAREER_POLES_ROUTES = {
  "/ergast/f1/drivers/kubica/qualifying/1/?limit=100&offset=0": loadFixture(
    "jolpica",
    "driver-career-poles-kubica.json",
  ),
};

const EMPTY_RACE_RESULTS = {
  "/ergast/f1/2025/4/results/?limit=100&offset=0": {
    MRData: {
      xmlns: "",
      series: "f1",
      url: "",
      limit: "100",
      offset: "0",
      total: "0",
      RaceTable: { season: "2025", round: "4", Races: [] },
    },
  },
  "/ergast/f1/2024/1/results/?limit=100&offset=0": {
    MRData: {
      xmlns: "",
      series: "f1",
      url: "",
      limit: "100",
      offset: "0",
      total: "0",
      RaceTable: { season: "2024", round: "1", Races: [] },
    },
  },
  "/ergast/f1/2023/1/results/?limit=100&offset=0": loadFixture(
    "jolpica",
    "race-results-2023-01.json",
  ),
  "/ergast/f1/2022/1/results/?limit=100&offset=0": {
    MRData: {
      xmlns: "",
      series: "f1",
      url: "",
      limit: "100",
      offset: "0",
      total: "0",
      RaceTable: { season: "2022", round: "1", Races: [] },
    },
  },
  "/ergast/f1/2021/1/results/?limit=100&offset=0": {
    MRData: {
      xmlns: "",
      series: "f1",
      url: "",
      limit: "100",
      offset: "0",
      total: "0",
      RaceTable: { season: "2021", round: "1", Races: [] },
    },
  },
};

const DRIVER_QUALIFYING_ROUTES = {
  "/ergast/f1/2023/drivers/max_verstappen/qualifying/?limit=100&offset=0":
    loadFixture("jolpica", "driver-qualifying-2023-verstappen.json"),
};

const CONSTRUCTOR_RESULTS_ROUTES = {
  "/ergast/f1/2023/constructors/red_bull/results/?limit=100&offset=0":
    loadFixture("jolpica", "constructor-results-2023-redbull.json"),
};

interface ProviderOptions {
  pageSize?: number;
}

function createProvider(
  routes: Record<string, unknown>,
  options: ProviderOptions = {},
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
    rateLimiter: { acquire: async () => undefined },
    cache: createMemoryCache(),
    pageSize: options.pageSize,
  });
  return { provider: createJolpicaProvider(client), stub };
}

function expectValid<T>(
  schema: { safeParse: (value: unknown) => { success: boolean } },
  value: T,
): void {
  expect(schema.safeParse(value).success).toBe(true);
}

describe("JolpicaProvider", () => {
  it("maps seasons to the domain model", async () => {
    const { provider } = createProvider(SEASONS_ROUTES, { pageSize: 30 });

    const seasons: Season[] = await provider.getSeasons();

    expect(seasons).toHaveLength(77);
    expect(seasons[0]).toEqual({ year: 1950 });
    expect(seasons[76]).toEqual({ year: 2026 });
    expectValid(seasonSchema.array(), seasons);
  });

  it("maps schedules including circuits and missing start times", async () => {
    const { provider } = createProvider(SCHEDULE_ROUTES);

    const modern: Race[] = await provider.getSchedule(2023);
    const old: Race[] = await provider.getSchedule(1950);

    expect(modern).toHaveLength(22);
    expect(modern[0]).toEqual({
      season: 2023,
      round: 1,
      name: "Bahrain Grand Prix",
      circuit: {
        id: "bahrain",
        name: "Bahrain International Circuit",
        locality: "Sakhir",
        country: "Bahrain",
        url: "https://en.wikipedia.org/wiki/Bahrain_International_Circuit",
        latitude: 26.0325,
        longitude: 50.5106,
      },
      date: "2023-03-05",
      time: "15:00:00Z",
      url: "https://en.wikipedia.org/wiki/2023_Bahrain_Grand_Prix",
      sessions: [
        {
          kind: "practice",
          name: "First Practice",
          date: "2023-03-03",
          time: "11:30:00Z",
        },
        {
          kind: "practice",
          name: "Second Practice",
          date: "2023-03-03",
          time: "15:00:00Z",
        },
        {
          kind: "practice",
          name: "Third Practice",
          date: "2023-03-04",
          time: "11:30:00Z",
        },
        {
          kind: "qualifying",
          name: "Qualifying",
          date: "2023-03-04",
          time: "15:00:00Z",
        },
      ],
    });
    expect(old[0]?.time).toBeNull();
    expectValid(raceSchema.array(), modern);
    expectValid(raceSchema.array(), old);
  });

  it("maps modern race results with times, fastest laps and retirements", async () => {
    const { provider } = createProvider(RESULTS_ROUTES);

    const results: RaceResult[] = await provider.getRaceResults(2023, 1);

    expect(results).toHaveLength(20);
    expect(results[0]).toMatchObject({
      position: 1,
      positionText: "1",
      points: 25,
      status: "Finished",
      time: { time: "1:33:56.736", millis: 5_636_736 },
      fastestLap: {
        rank: 6,
        lap: 44,
        time: { time: "1:36.236", millis: null },
      },
      driver: { id: "max_verstappen", code: "VER" },
      constructor: { id: "red_bull" },
    });

    const retired = results.find((result) => result.positionText === "R");
    expect(retired?.status).toBe("Retired");
    expect(retired?.time).toBeNull();
    expectValid(raceResultSchema.array(), results);
  });

  it("maps old race results without times or fastest laps", async () => {
    const { provider } = createProvider(RESULTS_ROUTES);

    const results: RaceResult[] = await provider.getRaceResults(1950, 1);

    expect(results).toHaveLength(23);
    expect(results.every((result) => result.fastestLap === null)).toBe(true);
    expect(results.some((result) => result.time === null)).toBe(true);
    expect(results.map((result) => result.status)).toContain("Engine");
    expectValid(raceResultSchema.array(), results);
  });

  it("maps qualifying results with optional phases and empty sessions", async () => {
    const { provider } = createProvider(QUALIFYING_ROUTES);

    const modern: QualifyingResult[] = await provider.getQualifyingResults(
      2023,
      1,
    );
    const old: QualifyingResult[] = await provider.getQualifyingResults(
      1950,
      1,
    );

    expect(modern).toHaveLength(20);
    expect(modern[0]?.position).toBe(1);
    expect(modern[0]?.q3).toBe("1:29.708");
    expect(modern.some((result) => result.q3 === null)).toBe(true);
    expect(old).toEqual([]);
    expectValid(qualifyingResultSchema.array(), modern);
  });

  it("maps sprint results where the fastest lap has no rank", async () => {
    const { provider } = createProvider(SPRINT_ROUTES);

    const sprint: SprintResult[] = await provider.getSprintResults(2023, 4);

    expect(sprint).toHaveLength(20);
    expect(sprint[0]?.driver.id).toBe("perez");
    expect(sprint[0]?.fastestLap).toEqual({
      rank: null,
      lap: 11,
      time: { time: "1:43.616", millis: null },
      averageSpeed: null,
    });
    expectValid(sprintResultSchema.array(), sprint);
  });

  it("maps modern and old driver standings, including unranked drivers", async () => {
    const { provider } = createProvider(DRIVER_STANDINGS_ROUTES);

    const modern: DriverStanding[] = await provider.getDriverStandings(2023);
    const old: DriverStanding[] = await provider.getDriverStandings(1950);

    expect(modern).toHaveLength(22);
    expect(modern[0]).toMatchObject({
      position: 1,
      points: 575,
      wins: 19,
      driver: { id: "max_verstappen" },
      constructors: [{ id: "red_bull" }],
    });
    expect(old).toHaveLength(81);
    expect(old.filter((standing) => standing.position === null)).toHaveLength(
      59,
    );
    expectValid(driverStandingSchema.array(), modern);
    expectValid(driverStandingSchema.array(), old);
  });

  it("maps driver standings after a specific round", async () => {
    const { provider } = createProvider(DRIVER_STANDINGS_ROUTES);

    const standings: DriverStanding[] = await provider.getDriverStandings(
      2023,
      22,
    );

    expect(standings).toHaveLength(22);
    expectValid(driverStandingSchema.array(), standings);
  });

  it("maps constructor standings and handles pre-1958 seasons", async () => {
    const { provider } = createProvider(CONSTRUCTOR_STANDINGS_ROUTES);

    const modern: ConstructorStanding[] =
      await provider.getConstructorStandings(2023);
    const old: ConstructorStanding[] =
      await provider.getConstructorStandings(1950);
    const afterRound: ConstructorStanding[] =
      await provider.getConstructorStandings(2023, 22);

    expect(modern).toHaveLength(10);
    expect(modern[0]).toMatchObject({
      position: 1,
      points: 860,
      wins: 21,
      constructor: { id: "red_bull" },
    });
    expect(old).toEqual([]);
    expect(afterRound).toEqual(modern);
    expectValid(constructorStandingSchema.array(), modern);
  });

  it("maps a driver's season results with the related races", async () => {
    const { provider } = createProvider(DRIVER_RESULTS_ROUTES);

    const results: DriverSeasonResult[] = await provider.getDriverSeasonResults(
      "max_verstappen",
      2023,
    );

    expect(results).toHaveLength(22);
    expect(results[0]).toMatchObject({
      race: { season: 2023, round: 1, name: "Bahrain Grand Prix" },
      result: {
        position: 1,
        points: 25,
        driver: { id: "max_verstappen" },
        constructor: { id: "red_bull" },
      },
    });
    expectValid(driverSeasonResultSchema.array(), results);
  });

  it("maps a driver's season qualifying with the related races", async () => {
    const { provider } = createProvider(DRIVER_QUALIFYING_ROUTES);

    const qualifying: DriverSeasonQualifying[] =
      await provider.getDriverSeasonQualifying("max_verstappen", 2023);

    expect(qualifying).toHaveLength(22);
    expect(qualifying[0]).toMatchObject({
      race: { season: 2023, round: 1, name: "Bahrain Grand Prix" },
      result: {
        position: 1,
        driver: { id: "max_verstappen" },
        constructor: { id: "red_bull" },
        q3: "1:29.708",
      },
    });
    expectValid(driverSeasonQualifyingSchema.array(), qualifying);
  });

  it("maps a constructor's season results grouped by race", async () => {
    const { provider } = createProvider(CONSTRUCTOR_RESULTS_ROUTES);

    const results: ConstructorSeasonResult[] =
      await provider.getConstructorSeasonResults("red_bull", 2023);

    expect(results).toHaveLength(22);
    expect(results[0]?.results).toHaveLength(2);
    expect(results[0]?.race.name).toBe("Bahrain Grand Prix");
    expect(
      results[0]?.results.every(
        (result) => result.constructor.id === "red_bull",
      ),
    ).toBe(true);
    expectValid(constructorSeasonResultSchema.array(), results);
  });

  it("maps a circuit's history with winners, poles and recent editions", async () => {
    const { provider } = createProvider({
      ...CIRCUIT_WINNERS_ROUTES,
      ...CIRCUIT_POLES_ROUTES,
      ...EMPTY_RACE_RESULTS,
    });

    const history: CircuitHistory | null =
      await provider.getCircuitHistory("bahrain");

    expect(history).not.toBeNull();
    expect(history?.circuit.id).toBe("bahrain");
    expect(history?.totalEditions).toBe(22);
    expect(history?.firstSeason).toBe(2004);
    expect(history?.lastSeason).toBe(2025);
    expect(history?.editions).toHaveLength(5);
    expect(history?.editions[0].race.season).toBe(2025);
    expect(history?.editions[0].winner.driver.id).toBe("piastri");
    expect(history?.editions[0].pole).not.toBeNull();
    expect(history?.wins.drivers[0].driver.id).toBe("hamilton");
    expect(history?.wins.drivers[0].count).toBe(5);
    expect(history?.poles.drivers[0].driver.id).toBe("hamilton");
    expect(history?.poles.drivers[0].count).toBe(3);
  });

  it("returns null for an unknown circuit", async () => {
    const { provider } = createProvider({
      "/ergast/f1/circuits/unknown/results/1/?limit=100&offset=0": {
        MRData: {
          xmlns: "",
          series: "f1",
          url: "",
          limit: "100",
          offset: "0",
          total: "0",
          RaceTable: { Races: [] },
        },
      },
      "/ergast/f1/circuits/unknown/qualifying/1/?limit=100&offset=0": {
        MRData: {
          xmlns: "",
          series: "f1",
          url: "",
          limit: "100",
          offset: "0",
          total: "0",
          RaceTable: { Races: [] },
        },
      },
    });

    const history = await provider.getCircuitHistory("unknown");
    expect(history).toBeNull();
  });

  it("aggregates a driver's full career from results and poles", async () => {
    const { provider } = createProvider({
      ...DRIVER_CAREER_RESULTS_ROUTES,
      ...DRIVER_CAREER_POLES_ROUTES,
    });

    const career: DriverCareer | null =
      await provider.getDriverCareer("kubica");

    expect(career).not.toBeNull();
    expect(career?.driver.id).toBe("kubica");
    expect(career?.totalRaces).toBe(99);
    expect(career?.totalWins).toBe(1);
    expect(career?.totalPodiums).toBe(12);
    expect(career?.totalPoles).toBe(1);
    expect(career?.totalFastestLaps).toBe(1);
    expect(career?.totalSeasons).toBe(7);
    expect(career?.firstSeason).toBe(2006);
    expect(career?.lastSeason).toBe(2021);
    expect(career?.seasons[0]?.season).toBe(2021);
    expectValid(driverCareerSchema, career);
  });

  it("returns null for a driver without career data", async () => {
    const empty = {
      MRData: {
        xmlns: "",
        series: "f1",
        url: "",
        limit: "100",
        offset: "0",
        total: "0",
        RaceTable: { Races: [] },
      },
    };
    const { provider } = createProvider({
      "/ergast/f1/drivers/unknown/results/?limit=100&offset=0": empty,
      "/ergast/f1/drivers/unknown/qualifying/1/?limit=100&offset=0": empty,
    });

    expect(await provider.getDriverCareer("unknown")).toBeNull();
  });
});
