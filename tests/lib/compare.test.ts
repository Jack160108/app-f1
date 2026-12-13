import { describe, expect, it } from "vitest";

import type {
  Constructor,
  Driver,
  DriverSeasonQualifying,
  DriverSeasonResult,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";
import { compareDrivers } from "@/lib/compare";

const driverA: Driver = {
  id: "driver_a",
  firstName: "Alex",
  lastName: "Alpha",
};

const driverB: Driver = {
  id: "driver_b",
  firstName: "Blake",
  lastName: "Beta",
};

const constructor: Constructor = {
  id: "team",
  name: "Team",
};

function race(round: number): Race {
  return {
    season: 2023,
    round,
    name: `Round ${round}`,
    circuit: {
      id: "circuit",
      name: "Circuit",
      locality: "Town",
      country: "Country",
    },
    date: "2023-03-05",
  };
}

type ResultOverrides = Partial<Omit<RaceResult, "constructor">>;

function result(
  round: number,
  driver: Driver,
  overrides: ResultOverrides = {},
): DriverSeasonResult {
  return {
    race: race(round),
    result: {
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
      ...overrides,
    },
  };
}

function qualifying(
  round: number,
  driver: Driver,
  position: number,
): DriverSeasonQualifying {
  const entry: QualifyingResult = {
    position,
    driver,
    constructor,
    q1: null,
    q2: null,
    q3: null,
  };
  return { race: race(round), result: entry };
}

describe("compareDrivers", () => {
  it("aggregates season stats and head-to-head results", () => {
    const comparison = compareDrivers(
      {
        driver: driverA,
        results: [
          result(1, driverA, {
            position: 1,
            positionText: "1",
            points: 25,
            fastestLap: {
              rank: 1,
              lap: 57,
              time: { time: "1:30.000", millis: 90_000 },
            },
          }),
          result(2, driverA, {
            position: 3,
            positionText: "3",
            points: 15,
          }),
        ],
        qualifying: [qualifying(1, driverA, 1), qualifying(2, driverA, 2)],
      },
      {
        driver: driverB,
        results: [
          result(2, driverB, {
            position: 1,
            positionText: "1",
            points: 25,
          }),
          result(3, driverB, {
            position: 2,
            positionText: "2",
            points: 18,
          }),
        ],
        qualifying: [qualifying(1, driverB, 2), qualifying(2, driverB, 1)],
      },
    );

    expect(comparison.left).toMatchObject({
      starts: 2,
      points: 40,
      wins: 1,
      podiums: 2,
      poles: 1,
      fastestLaps: 1,
      retirements: 0,
    });
    expect(comparison.right).toMatchObject({
      starts: 2,
      points: 43,
      wins: 1,
      podiums: 2,
      poles: 1,
    });
    expect(comparison.race).toEqual({ left: 0, right: 1, compared: 1 });
    expect(comparison.qualifying).toEqual({
      left: 1,
      right: 1,
      compared: 2,
    });
    expect(comparison.rounds.map((entry) => entry.round)).toEqual([1, 2, 3]);
  });

  it("excludes retirements and disqualifications from race head-to-head", () => {
    const comparison = compareDrivers(
      {
        driver: driverA,
        results: [
          result(1, driverA, {
            position: 18,
            positionText: "R",
            status: "Retired",
            points: 0,
          }),
          result(2, driverA, {
            position: 1,
            positionText: "D",
            status: "Disqualified",
            points: 0,
          }),
        ],
        qualifying: [],
      },
      {
        driver: driverB,
        results: [
          result(1, driverB, { position: 2, positionText: "2", points: 18 }),
          result(2, driverB, { position: 2, positionText: "2", points: 18 }),
        ],
        qualifying: [],
      },
    );

    expect(comparison.left.retirements).toBe(1);
    expect(comparison.left.wins).toBe(0);
    expect(comparison.left.podiums).toBe(0);
    expect(comparison.race).toEqual({ left: 0, right: 0, compared: 0 });
    expect(comparison.rounds[0]?.raceWinner).toBeNull();
    expect(comparison.rounds[1]?.raceWinner).toBeNull();
  });

  it("leaves missing qualifying data as not available", () => {
    const comparison = compareDrivers(
      {
        driver: driverA,
        results: [result(1, driverA)],
        qualifying: [],
      },
      {
        driver: driverB,
        results: [result(1, driverB, { position: 2, positionText: "2" })],
        qualifying: [qualifying(2, driverB, 1)],
      },
    );

    expect(comparison.qualifying).toEqual({ left: 0, right: 0, compared: 0 });
    expect(comparison.rounds[0]?.leftQualifying).toBeNull();
    expect(comparison.rounds[0]?.rightQualifying).toBeNull();
    expect(comparison.rounds[1]?.leftQualifying).toBeNull();
    expect(comparison.rounds[1]?.rightQualifying).not.toBeNull();
  });

  it("does not count ties as head-to-head wins", () => {
    const comparison = compareDrivers(
      {
        driver: driverA,
        results: [result(1, driverA, { position: 4, positionText: "4" })],
        qualifying: [qualifying(1, driverA, 4)],
      },
      {
        driver: driverB,
        results: [result(1, driverB, { position: 4, positionText: "4" })],
        qualifying: [qualifying(1, driverB, 4)],
      },
    );

    expect(comparison.race).toEqual({ left: 0, right: 0, compared: 1 });
    expect(comparison.qualifying).toEqual({
      left: 0,
      right: 0,
      compared: 1,
    });
  });
});
