import { describe, expect, it } from "vitest";

import type { RaceResult } from "@/domain";
import { findFastestLapDriverId } from "@/lib/results";

function createResult(
  driverId: string,
  fastestLap: RaceResult["fastestLap"],
): RaceResult {
  return {
    position: 1,
    positionText: "1",
    driver: {
      id: driverId,
      code: null,
      firstName: "Test",
      lastName: driverId,
    },
    constructor: { id: "team", name: "Team" },
    grid: 1,
    laps: 50,
    status: "Finished",
    points: 25,
    time: null,
    fastestLap,
  };
}

describe("findFastestLapDriverId", () => {
  it("prefers the lap ranked first", () => {
    const results = [
      createResult("verstappen", {
        rank: 6,
        lap: 44,
        time: { time: "1:36.000" },
      }),
      createResult("perez", {
        rank: 1,
        lap: 51,
        time: { time: "1:35.500" },
      }),
    ];

    expect(findFastestLapDriverId(results)).toBe("perez");
  });

  it("compares lap times when ranks are missing", () => {
    const results = [
      createResult("leclerc", {
        rank: null,
        lap: 10,
        time: { time: "1:43.646" },
      }),
      createResult("norris", {
        rank: null,
        lap: 11,
        time: { time: "1:43.616" },
      }),
      createResult("hamilton", {
        rank: null,
        lap: 9,
        time: { time: "1:43.900" },
      }),
    ];

    expect(findFastestLapDriverId(results)).toBe("norris");
  });

  it("uses provided milliseconds when available", () => {
    const results = [
      createResult("alonso", {
        rank: null,
        lap: null,
        time: { time: "1:00.001", millis: 60_001 },
      }),
      createResult("russell", {
        rank: null,
        lap: null,
        time: { time: "1:00.000", millis: 60_000 },
      }),
    ];

    expect(findFastestLapDriverId(results)).toBe("russell");
  });

  it("returns null when no fastest lap data exists", () => {
    const results = [
      createResult("fangio", null),
      createResult("ascari", { rank: null, lap: null, time: null }),
    ];

    expect(findFastestLapDriverId(results)).toBeNull();
  });

  it("returns null for empty results", () => {
    expect(findFastestLapDriverId([])).toBeNull();
  });
});
