import { describe, expect, it } from "vitest";

import type {
  Circuit,
  Constructor,
  Driver,
  Race,
  RaceResult,
  QualifyingResult,
} from "@/domain";
import {
  CIRCUIT_RECORD_LIMIT,
  RECENT_CIRCUIT_EDITIONS,
  buildCircuitHistory,
  circuitEditionKey,
  rankConstructors,
  rankDrivers,
} from "@/lib/circuit-history";

function makeDriver(id: string, firstName: string, lastName: string): Driver {
  return {
    id,
    firstName,
    lastName,
    nationality: "Test",
    code: "TST",
    number: 1,
    dateOfBirth: "2000-01-01",
    url: null,
  };
}

function makeConstructor(id: string, name: string): Constructor {
  return { id, name, nationality: "Test", url: null };
}

function makeCircuit(id: string, name: string): Circuit {
  return {
    id,
    name,
    locality: "Test",
    country: "Test",
    url: null,
    latitude: null,
    longitude: null,
  };
}

function makeRace(
  season: number,
  round: number,
  circuit: Circuit,
  name = `Grand Prix ${season}`,
): Race {
  return {
    season,
    round,
    name,
    circuit,
    date: `${season}-03-05`,
    time: "15:00:00Z",
    url: null,
    sessions: [],
  };
}

type ResultOverrides = Partial<Omit<RaceResult, "constructor">>;

function makeResult(
  driver: Driver,
  constructor: Constructor,
  overrides: ResultOverrides = {},
): RaceResult {
  return {
    position: 1,
    positionText: "1",
    driver,
    constructor,
    grid: 1,
    laps: 57,
    status: "Finished",
    points: 25,
    time: null,
    fastestLap: null,
    number: null,
    ...overrides,
  };
}

function makePole(driver: Driver, constructor: Constructor): QualifyingResult {
  return {
    position: 1,
    driver,
    constructor,
    q1: "1:30.000",
    q2: "1:29.500",
    q3: "1:29.000",
  };
}

describe("circuitEditionKey", () => {
  it("generates a unique key from season and round", () => {
    const race = makeRace(2023, 1, makeCircuit("bahrain", "Bahrain"));
    expect(circuitEditionKey(race)).toBe("2023:1");
  });
});

describe("rankDrivers", () => {
  it("sorts by count descending then by last name", () => {
    const d1 = makeDriver("a", "A", "Alpha");
    const d2 = makeDriver("b", "B", "Beta");
    const c = makeConstructor("c", "Constructor");

    const entries = [
      { result: makeResult(d1, c) },
      { result: makeResult(d2, c) },
      { result: makeResult(d1, c) },
    ];

    const ranked = rankDrivers(entries);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].driver.id).toBe("a");
    expect(ranked[0].count).toBe(2);
    expect(ranked[1].driver.id).toBe("b");
    expect(ranked[1].count).toBe(1);
  });

  it("limits to CIRCUIT_RECORD_LIMIT", () => {
    const c = makeConstructor("c", "Constructor");
    const entries = Array.from(
      { length: CIRCUIT_RECORD_LIMIT + 2 },
      (_, i) => ({
        result: makeResult(makeDriver(`d${i}`, `D${i}`, `Driver${i}`), c),
      }),
    );
    const ranked = rankDrivers(entries);
    expect(ranked).toHaveLength(CIRCUIT_RECORD_LIMIT);
  });
});

describe("rankConstructors", () => {
  it("sorts by count descending then by name", () => {
    const d = makeDriver("d", "D", "Driver");
    const c1 = makeConstructor("c1", "A Constructor");
    const c2 = makeConstructor("c2", "B Constructor");

    const entries = [
      { result: makeResult(d, c1) },
      { result: makeResult(d, c2) },
      { result: makeResult(d, c1) },
    ];

    const ranked = rankConstructors(entries);
    expect(ranked).toHaveLength(2);
    expect(ranked[0].constructor.id).toBe("c1");
    expect(ranked[0].count).toBe(2);
    expect(ranked[1].constructor.id).toBe("c2");
    expect(ranked[1].count).toBe(1);
  });
});

describe("buildCircuitHistory", () => {
  const circuit = makeCircuit("bahrain", "Bahrain International Circuit");
  const d1 = makeDriver("max_verstappen", "Max", "Verstappen");
  const d2 = makeDriver("hamilton", "Lewis", "Hamilton");
  const c1 = makeConstructor("red_bull", "Red Bull");
  const c2 = makeConstructor("mercedes", "Mercedes");

  it("aggregates records and recent editions", () => {
    const races = [
      makeRace(2025, 1, circuit, "2025 Bahrain GP"),
      makeRace(2024, 1, circuit, "2024 Bahrain GP"),
      makeRace(2023, 1, circuit, "2023 Bahrain GP"),
      makeRace(2022, 1, circuit, "2022 Bahrain GP"),
      makeRace(2021, 1, circuit, "2021 Bahrain GP"),
      makeRace(2020, 1, circuit, "2020 Bahrain GP"),
    ];

    const winners = races.map((race, i) => ({
      race,
      result: makeResult(i % 2 === 0 ? d1 : d2, i % 2 === 0 ? c1 : c2),
    }));

    const poles = races.map((race, i) => ({
      race,
      result: makePole(i % 2 === 0 ? d1 : d2, i % 2 === 0 ? c1 : c2),
    }));

    const recentResults = new Map<string, RaceResult[]>();
    recentResults.set("2025:1", [
      makeResult(d1, c1, {
        fastestLap: {
          rank: 1,
          lap: 10,
          time: { time: "1:30.000", millis: 5400000 },
          averageSpeed: 200,
        },
      }),
      makeResult(d2, c2),
    ]);
    recentResults.set("2024:1", [makeResult(d2, c2), makeResult(d1, c1)]);
    recentResults.set("2023:1", [
      makeResult(d1, c1, {
        fastestLap: {
          rank: 1,
          lap: 5,
          time: { time: "1:31.000", millis: 5460000 },
          averageSpeed: 200,
        },
      }),
    ]);

    const history = buildCircuitHistory({
      circuit,
      winners,
      poles,
      recentResults,
    });

    expect(history.circuit.id).toBe("bahrain");
    expect(history.totalEditions).toBe(6);
    expect(history.firstSeason).toBe(2020);
    expect(history.lastSeason).toBe(2025);
    expect(history.editions).toHaveLength(RECENT_CIRCUIT_EDITIONS);
    expect(history.editions[0].race.season).toBe(2025);
    expect(history.editions[4].race.season).toBe(2021);
    expect(history.editions[0].winner.driver.id).toBe("max_verstappen");
    expect(history.editions[0].pole).not.toBeNull();
    expect(history.editions[0].fastestLap).not.toBeNull();
    expect(history.editions[1].fastestLap).toBeNull();
    expect(history.wins.drivers[0].driver.id).toBe("hamilton");
    expect(history.wins.drivers[0].count).toBe(3);
    expect(history.poles.drivers[0].driver.id).toBe("hamilton");
    expect(history.poles.drivers[0].count).toBe(3);
  });

  it("handles missing poles gracefully", () => {
    const races = [makeRace(2023, 1, circuit)];
    const winners = races.map((race) => ({
      race,
      result: makeResult(d1, c1),
    }));
    const poles: Array<{ race: Race; result: QualifyingResult }> = [];
    const recentResults = new Map<string, RaceResult[]>();

    const history = buildCircuitHistory({
      circuit,
      winners,
      poles,
      recentResults,
    });

    expect(history.poles.drivers).toHaveLength(0);
    expect(history.poles.constructors).toHaveLength(0);
    expect(history.editions[0].pole).toBeNull();
  });

  it("orders editions by season and round descending", () => {
    const raceA = makeRace(2023, 2, circuit, "Second GP");
    const raceB = makeRace(2023, 1, circuit, "First GP");
    const winners = [
      { race: raceA, result: makeResult(d1, c1) },
      { race: raceB, result: makeResult(d2, c2) },
    ];
    const history = buildCircuitHistory({
      circuit,
      winners,
      poles: [],
      recentResults: new Map(),
    });
    expect(history.editions[0].race.round).toBe(2);
    expect(history.editions[1].race.round).toBe(1);
  });

  it("derives first/last season from winners and poles", () => {
    const raceOld = makeRace(2010, 1, circuit);
    const raceNew = makeRace(2025, 1, circuit);
    const winners = [
      { race: raceOld, result: makeResult(d1, c1) },
      { race: raceNew, result: makeResult(d2, c2) },
    ];
    const poles = [
      { race: makeRace(2005, 1, circuit), result: makePole(d1, c1) },
    ];
    const history = buildCircuitHistory({
      circuit,
      winners,
      poles,
      recentResults: new Map(),
    });
    expect(history.firstSeason).toBe(2005);
    expect(history.lastSeason).toBe(2025);
  });

  it("handles empty winners and poles", () => {
    const history = buildCircuitHistory({
      circuit,
      winners: [],
      poles: [],
      recentResults: new Map(),
    });
    expect(history.totalEditions).toBe(0);
    expect(history.firstSeason).toBeNull();
    expect(history.lastSeason).toBeNull();
    expect(history.editions).toHaveLength(0);
  });
});
