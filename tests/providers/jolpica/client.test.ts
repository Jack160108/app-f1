import { describe, expect, it, vi } from "vitest";

import { createHttpClient } from "@/lib/http";
import {
  JOLPICA_USER_AGENT,
  JolpicaResponseError,
  createJolpicaClient,
} from "@/providers/jolpica/client";

import {
  createFetchStub,
  createJsonResponse,
  loadFixture,
} from "../../helpers/http";

function createFixtureFetch(routes: Record<string, unknown>) {
  return createFetchStub((url) => {
    const parsed = new URL(url);
    const key = `${parsed.pathname}${parsed.search}`;
    const fixture = routes[key];
    if (fixture === undefined) {
      throw new Error(`Unexpected fetch URL: ${url}`);
    }
    return createJsonResponse(fixture);
  });
}

interface ClientOverrides {
  pageSize?: number;
  rateLimiter?: { acquire: () => Promise<void> };
}

function createClient(
  routes: Record<string, unknown>,
  overrides: ClientOverrides = {},
) {
  const stub = createFixtureFetch(routes);
  const client = createJolpicaClient({
    http: createHttpClient({ fetch: stub.fetch, maxRetries: 0 }),
    pageSize: overrides.pageSize,
    rateLimiter: overrides.rateLimiter,
  });
  return { client, stub };
}

describe("Jolpica client", () => {
  it("fetches and validates the 2023 schedule", async () => {
    const { client, stub } = createClient({
      "/ergast/f1/2023/races/?limit=100&offset=0": loadFixture(
        "jolpica",
        "schedule-2023.json",
      ),
    });

    const races = await client.getSchedule(2023);

    expect(races).toHaveLength(22);
    expect(races[0]?.raceName).toBe("Bahrain Grand Prix");
    expect(races[0]?.season).toBe("2023");
    expect(races[21]?.round).toBe("22");
    expect(stub.calls[0]?.init?.headers).toEqual({
      Accept: "application/json",
      "User-Agent": JOLPICA_USER_AGENT,
    });
  });

  it("fetches the 1950 schedule", async () => {
    const { client } = createClient({
      "/ergast/f1/1950/races/?limit=100&offset=0": loadFixture(
        "jolpica",
        "schedule-1950.json",
      ),
    });

    const races = await client.getSchedule(1950);

    expect(races).toHaveLength(7);
    expect(races[0]?.raceName).toBe("British Grand Prix");
    expect(races[0]?.time).toBeUndefined();
  });

  it("paginates seasons using MRData.limit and MRData.total", async () => {
    const { client, stub } = createClient(
      {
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
      },
      { pageSize: 30 },
    );

    const seasons = await client.getSeasons();

    expect(seasons).toHaveLength(77);
    expect(seasons[0]?.season).toBe("1950");
    expect(seasons[76]?.season).toBe("2026");
    expect(new Set(seasons.map((season) => season.season)).size).toBe(77);
    expect(stub.calls).toHaveLength(3);
  });

  it("fetches modern race results with optional time and fastest lap", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/1/results/?limit=100&offset=0": loadFixture(
        "jolpica",
        "race-results-2023-01.json",
      ),
    });

    const races = await client.getRaceResults(2023, 1);

    expect(races).toHaveLength(1);
    const results = races[0]?.Results ?? [];
    expect(results).toHaveLength(20);
    expect(results[0]?.Driver.driverId).toBe("max_verstappen");
    expect(results[0]?.Time?.time).toBe("1:33:56.736");
    expect(results[0]?.FastestLap?.rank).toBeDefined();
    expect(results.some((result) => result.FastestLap?.rank === "1")).toBe(
      true,
    );
    expect(results.some((result) => result.Time === undefined)).toBe(true);
  });

  it("fetches 1950 race results without fastest lap data", async () => {
    const { client } = createClient({
      "/ergast/f1/1950/1/results/?limit=100&offset=0": loadFixture(
        "jolpica",
        "race-results-1950-01.json",
      ),
    });

    const races = await client.getRaceResults(1950, 1);

    expect(races).toHaveLength(1);
    expect(races[0]?.Results).toHaveLength(23);
    expect(
      races[0]?.Results.every((result) => result.FastestLap === undefined),
    ).toBe(true);
  });

  it("merges paginated race results by season and round", async () => {
    const { client, stub } = createClient(
      {
        "/ergast/f1/2023/1/results/?limit=10&offset=0": loadFixture(
          "jolpica",
          "race-results-2023-01-page-1.json",
        ),
        "/ergast/f1/2023/1/results/?limit=10&offset=10": loadFixture(
          "jolpica",
          "race-results-2023-01-page-2.json",
        ),
      },
      { pageSize: 10 },
    );

    const races = await client.getRaceResults(2023, 1);

    expect(races).toHaveLength(1);
    expect(races[0]?.Results).toHaveLength(20);
    expect(
      new Set(races[0]?.Results.map((result) => result.Driver.driverId)).size,
    ).toBe(20);
    expect(stub.calls).toHaveLength(2);
  });

  it("fetches qualifying results with optional phases", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/1/qualifying/?limit=100&offset=0": loadFixture(
        "jolpica",
        "qualifying-2023-01.json",
      ),
    });

    const races = await client.getQualifyingResults(2023, 1);

    const results = races[0]?.QualifyingResults ?? [];
    expect(results).toHaveLength(20);
    expect(results[0]?.Q3).toBe("1:29.708");
    expect(results.some((result) => result.Q3 === undefined)).toBe(true);
  });

  it("returns an empty list when no qualifying data exists", async () => {
    const { client } = createClient({
      "/ergast/f1/1950/1/qualifying/?limit=100&offset=0": loadFixture(
        "jolpica",
        "qualifying-1950-01.json",
      ),
    });

    await expect(client.getQualifyingResults(1950, 1)).resolves.toEqual([]);
  });

  it("fetches sprint results", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/4/sprint/?limit=100&offset=0": loadFixture(
        "jolpica",
        "sprint-2023-04.json",
      ),
    });

    const races = await client.getSprintResults(2023, 4);

    expect(races[0]?.SprintResults).toHaveLength(20);
    expect(races[0]?.SprintResults[0]?.Driver.driverId).toBe("perez");
  });

  it("merges all season results across pages", async () => {
    const { client, stub } = createClient(
      {
        "/ergast/f1/2023/results/?limit=10&offset=0": loadFixture(
          "jolpica",
          "race-results-2023-01-page-1.json",
        ),
        "/ergast/f1/2023/results/?limit=10&offset=10": loadFixture(
          "jolpica",
          "race-results-2023-01-page-2.json",
        ),
      },
      { pageSize: 10 },
    );

    const races = await client.getSeasonResults(2023);

    expect(races).toHaveLength(1);
    expect(races[0]?.Results).toHaveLength(20);
    expect(stub.calls).toHaveLength(2);
  });

  it("fetches all sprint results for a season", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/sprint/?limit=100&offset=0": loadFixture(
        "jolpica",
        "sprint-2023-04.json",
      ),
    });

    const races = await client.getSeasonSprintResults(2023);

    expect(races[0]?.round).toBe("4");
    expect(races[0]?.SprintResults).toHaveLength(20);
  });

  it("fetches driver standings and keeps missing positions", async () => {
    const { client } = createClient({
      "/ergast/f1/1950/driverstandings/?limit=100&offset=0": loadFixture(
        "jolpica",
        "driver-standings-1950.json",
      ),
    });

    const lists = await client.getDriverStandings(1950);

    expect(lists).toHaveLength(1);
    expect(lists[0]?.DriverStandings).toHaveLength(81);
    expect(lists[0]?.DriverStandings[0]?.Driver.driverId).toBe("farina");
    expect(
      lists[0]?.DriverStandings.some(
        (standing) => standing.position === undefined,
      ),
    ).toBe(true);
  });

  it("merges paginated standings by season and round", async () => {
    const { client, stub } = createClient(
      {
        "/ergast/f1/1950/driverstandings/?limit=30&offset=0": loadFixture(
          "jolpica",
          "driver-standings-1950-page-1.json",
        ),
        "/ergast/f1/1950/driverstandings/?limit=30&offset=30": loadFixture(
          "jolpica",
          "driver-standings-1950-page-2.json",
        ),
        "/ergast/f1/1950/driverstandings/?limit=30&offset=60": loadFixture(
          "jolpica",
          "driver-standings-1950-page-3.json",
        ),
      },
      { pageSize: 30 },
    );

    const lists = await client.getDriverStandings(1950);

    expect(lists).toHaveLength(1);
    expect(lists[0]?.DriverStandings).toHaveLength(81);
    expect(
      new Set(
        lists[0]?.DriverStandings.map((standing) => standing.Driver.driverId),
      ).size,
    ).toBe(81);
    expect(stub.calls).toHaveLength(3);
  });

  it("fetches constructor standings and handles pre-1958 seasons", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/constructorstandings/?limit=100&offset=0": loadFixture(
        "jolpica",
        "constructor-standings-2023.json",
      ),
      "/ergast/f1/1950/constructorstandings/?limit=100&offset=0": loadFixture(
        "jolpica",
        "constructor-standings-1950.json",
      ),
    });

    const modern = await client.getConstructorStandings(2023);
    const old = await client.getConstructorStandings(1950);

    expect(modern[0]?.ConstructorStandings).toHaveLength(10);
    expect(modern[0]?.ConstructorStandings[0]?.Constructor.name).toBe(
      "Red Bull",
    );
    expect(old).toEqual([]);
  });

  it("rejects responses that do not match the raw schema", async () => {
    const fixture = structuredClone(
      loadFixture("jolpica", "schedule-2023.json"),
    ) as { MRData: { total: unknown } };
    fixture.MRData.total = 22;

    const { client, stub } = createClient({
      "/ergast/f1/2023/races/?limit=100&offset=0": fixture,
    });

    const error = await client
      .getSchedule(2023)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(JolpicaResponseError);
    expect((error as JolpicaResponseError).zodError.issues[0]?.path).toEqual([
      "MRData",
      "total",
    ]);
    expect(stub.calls).toHaveLength(1);
  });

  it("throttles every HTTP request through the rate limiter", async () => {
    const acquire = vi.fn(() => Promise.resolve());
    const { client } = createClient(
      {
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
      },
      { pageSize: 30, rateLimiter: { acquire } },
    );

    await client.getSeasons();

    expect(acquire).toHaveBeenCalledTimes(3);
  });

  it("validates season, round and pagination options", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/races/?limit=100&offset=0": loadFixture(
        "jolpica",
        "schedule-2023.json",
      ),
    });

    await expect(client.getSchedule(1949)).rejects.toBeInstanceOf(RangeError);
    await expect(client.getRaceResults(2023, 0)).rejects.toBeInstanceOf(
      RangeError,
    );
    expect(() =>
      createJolpicaClient({
        http: createHttpClient({
          fetch: createFetchStub(() => createJsonResponse({})).fetch,
        }),
        pageSize: 101,
      }),
    ).toThrow(RangeError);
  });

  it("fetches driver and constructor season results", async () => {
    const driverResponse = loadFixture(
      "jolpica",
      "driver-results-2023-verstappen.json",
    );
    const constructorResponse = loadFixture(
      "jolpica",
      "constructor-results-2023-redbull.json",
    );
    const { client } = createClient({
      "/ergast/f1/2023/drivers/max_verstappen/results/?limit=100&offset=0":
        driverResponse,
      "/ergast/f1/2023/constructors/red_bull/results/?limit=100&offset=0":
        constructorResponse,
    });

    const driverRaces = await client.getDriverSeasonResults(
      2023,
      "max_verstappen",
    );
    const constructorRaces = await client.getConstructorSeasonResults(
      2023,
      "red_bull",
    );

    expect(driverRaces).toHaveLength(22);
    expect(driverRaces[0]?.Results).toHaveLength(1);
    expect(constructorRaces).toHaveLength(22);
    expect(constructorRaces[0]?.Results).toHaveLength(2);
    await expect(
      client.getDriverSeasonResults(2023, "  "),
    ).rejects.toBeInstanceOf(RangeError);
  });

  it("fetches a driver's qualifying results for a season", async () => {
    const { client } = createClient({
      "/ergast/f1/2023/drivers/max_verstappen/qualifying/?limit=100&offset=0":
        loadFixture("jolpica", "driver-qualifying-2023-verstappen.json"),
    });

    const races = await client.getDriverSeasonQualifying(
      2023,
      "max_verstappen",
    );

    expect(races).toHaveLength(22);
    expect(races[0]?.QualifyingResults).toHaveLength(1);
    expect(races[0]?.QualifyingResults[0]?.Q3).toBe("1:29.708");
    await expect(
      client.getDriverSeasonQualifying(2023, "  "),
    ).rejects.toBeInstanceOf(RangeError);
  });

  it("fetches circuit winners", async () => {
    const { client } = createClient({
      "/ergast/f1/circuits/bahrain/results/1/?limit=100&offset=0": loadFixture(
        "jolpica",
        "circuit-winners-bahrain.json",
      ),
    });

    const races = await client.getCircuitWinners("bahrain");

    expect(races).toHaveLength(22);
    expect(races[0]?.Results).toHaveLength(1);
    expect(races[0]?.Results[0]?.Driver.driverId).toBe("michael_schumacher");
    expect(races[0]?.season).toBe("2004");
    await expect(client.getCircuitWinners("  ")).rejects.toBeInstanceOf(
      RangeError,
    );
  });

  it("fetches a driver's full career results and poles", async () => {
    const { client } = createClient({
      "/ergast/f1/drivers/kubica/results/?limit=100&offset=0": loadFixture(
        "jolpica",
        "driver-career-results-kubica.json",
      ),
      "/ergast/f1/drivers/kubica/qualifying/1/?limit=100&offset=0": loadFixture(
        "jolpica",
        "driver-career-poles-kubica.json",
      ),
    });

    const races = await client.getDriverCareerResults("kubica");
    const poles = await client.getDriverCareerPoles("kubica");

    expect(races).toHaveLength(99);
    expect(races[0]?.Results[0]?.Driver.driverId).toBe("kubica");
    expect(races[0]?.season).toBe("2006");
    expect(poles).toHaveLength(1);
    expect(poles[0]?.QualifyingResults[0]?.Driver.driverId).toBe("kubica");
    await expect(client.getDriverCareerResults("  ")).rejects.toBeInstanceOf(
      RangeError,
    );
    await expect(client.getDriverCareerPoles("  ")).rejects.toBeInstanceOf(
      RangeError,
    );
  });

  it("fetches circuit poles", async () => {
    const { client } = createClient({
      "/ergast/f1/circuits/bahrain/qualifying/1/?limit=100&offset=0":
        loadFixture("jolpica", "circuit-poles-bahrain.json"),
    });

    const races = await client.getCircuitPoles("bahrain");

    expect(races).toHaveLength(22);
    expect(races[0]?.QualifyingResults).toHaveLength(1);
    expect(races[0]?.QualifyingResults[0]?.Driver.driverId).toBe(
      "michael_schumacher",
    );
    expect(races[0]?.season).toBe("2004");
    await expect(client.getCircuitPoles("  ")).rejects.toBeInstanceOf(
      RangeError,
    );
  });
});
