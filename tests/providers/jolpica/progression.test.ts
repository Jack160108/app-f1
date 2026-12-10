import { describe, expect, it } from "vitest";

import type { RaceResult } from "@/domain";
import {
  buildProgression,
  type ProgressionRound,
} from "@/providers/jolpica/progression";

const driverA = {
  id: "driver_a",
  code: "DRA",
  firstName: "Alpha",
  lastName: "Driver",
  nationality: "Italian",
};
const driverB = {
  id: "driver_b",
  code: "DRB",
  firstName: "Beta",
  lastName: "Driver",
  nationality: "French",
};
const teamX = { id: "team_x", name: "Team X", nationality: "Italian" };
const teamY = { id: "team_y", name: "Team Y", nationality: "French" };

function result(
  driver: RaceResult["driver"],
  constructor: RaceResult["constructor"],
  position: number | null,
  points: number,
): RaceResult {
  return {
    position,
    positionText: position === null ? "R" : String(position),
    driver,
    constructor,
    grid: null,
    laps: 50,
    status: "Finished",
    points,
    time: null,
    fastestLap: null,
  };
}

function round(
  roundNumber: number,
  results: readonly RaceResult[],
): ProgressionRound {
  return { round: roundNumber, results };
}

describe("buildProgression", () => {
  it("accumulates points round by round and carries totals forward", () => {
    const { drivers } = buildProgression([
      round(1, [result(driverA, teamX, 1, 25)]),
      round(2, [result(driverB, teamY, 1, 25)]),
      round(3, [result(driverA, teamX, 1, 15)]),
    ]);

    const alpha = drivers.find((entry) => entry.driver.id === "driver_a");
    expect(alpha?.progression).toEqual([
      { round: 1, position: null, totalPoints: 25 },
      { round: 2, position: null, totalPoints: 25 },
      { round: 3, position: null, totalPoints: 40 },
    ]);
  });

  it("adds sprint points to the same round and orders by final total", () => {
    const { drivers } = buildProgression([
      round(1, [result(driverA, teamX, 1, 25), result(driverB, teamY, 2, 18)]),
      round(2, [result(driverA, teamX, 2, 18), result(driverB, teamY, 1, 25)]),
      round(2, [result(driverA, teamX, 1, 8), result(driverB, teamY, 2, 7)]),
    ]);

    expect(drivers.map((entry) => entry.driver.id)).toEqual([
      "driver_a",
      "driver_b",
    ]);
    expect(drivers[0]?.progression).toEqual([
      { round: 1, position: null, totalPoints: 25 },
      { round: 2, position: null, totalPoints: 51 },
    ]);
  });

  it("aggregates constructor points from every driver result", () => {
    const { constructors } = buildProgression([
      round(1, [result(driverA, teamX, 1, 25), result(driverB, teamY, 2, 18)]),
      round(2, [result(driverA, teamX, 2, 18), result(driverB, teamY, 1, 25)]),
    ]);

    expect(constructors.map((entry) => entry.constructor.id)).toEqual([
      "team_x",
      "team_y",
    ]);
    expect(constructors[0]?.progression).toEqual([
      { round: 1, position: null, totalPoints: 25 },
      { round: 2, position: null, totalPoints: 43 },
    ]);
  });

  it("splits points when a driver changes constructor", () => {
    const { drivers, constructors } = buildProgression([
      round(1, [result(driverA, teamX, 1, 25)]),
      round(2, [result(driverA, teamY, 2, 18)]),
    ]);

    expect(drivers[0]?.constructor.id).toBe("team_y");
    expect(constructors.map((entry) => entry.constructor.id)).toEqual([
      "team_x",
      "team_y",
    ]);
    expect(constructors[0]?.progression).toEqual([
      { round: 1, position: null, totalPoints: 25 },
      { round: 2, position: null, totalPoints: 25 },
    ]);
    expect(constructors[1]?.progression).toEqual([
      { round: 2, position: null, totalPoints: 18 },
    ]);
  });

  it("returns empty lists when there are no results", () => {
    expect(buildProgression([])).toEqual({ drivers: [], constructors: [] });
    expect(buildProgression([round(1, [])])).toEqual({
      drivers: [],
      constructors: [],
    });
  });
});
