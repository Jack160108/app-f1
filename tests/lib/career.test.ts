import { describe, expect, it } from "vitest";

import type {
  Constructor,
  Driver,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";
import { buildDriverCareer } from "@/lib/career";

function makeDriver(): Driver {
  return {
    id: "test_driver",
    firstName: "Test",
    lastName: "Driver",
    nationality: "Italian",
    code: "TST",
    number: 1,
    dateOfBirth: "1990-01-01",
    url: null,
  };
}

const driver = makeDriver();

const constructor: Constructor = {
  id: "test_team",
  name: "Test Team",
  nationality: "Italian",
  url: null,
};

function makeRace(season: number, round: number): Race {
  return {
    season,
    round,
    name: `Grand Prix ${season} ${round}`,
    circuit: {
      id: "test_circuit",
      name: "Test Circuit",
      locality: "Test",
      country: "Test",
      url: null,
      latitude: null,
      longitude: null,
    },
    date: `${season}-03-05`,
    time: "15:00:00Z",
    url: null,
    sessions: [],
  };
}

type ResultOverrides = Partial<Omit<RaceResult, "driver" | "constructor">>;

function makeResult(overrides: ResultOverrides = {}): RaceResult {
  return {
    number: 1,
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
  };
}

function makePole(position = 1): QualifyingResult {
  return {
    number: 1,
    position,
    driver,
    constructor,
    q1: "1:30.000",
    q2: null,
    q3: null,
  };
}

function fastestLap(rank: number): RaceResult["fastestLap"] {
  return {
    rank,
    lap: 10,
    time: { time: "1:30.000", millis: null },
    averageSpeed: null,
  };
}

describe("buildDriverCareer", () => {
  it("aggregates totals and per-season rows in descending order", () => {
    const career = buildDriverCareer(
      driver,
      [
        { race: makeRace(2020, 1), result: makeResult() },
        { race: makeRace(2020, 2), result: makeResult({ position: 4 }) },
        {
          race: makeRace(2021, 1),
          result: makeResult({ position: 2, fastestLap: fastestLap(1) }),
        },
        { race: makeRace(2021, 2), result: makeResult({ position: null }) },
      ],
      [],
    );

    expect(career.seasons.map((season) => season.season)).toEqual([2021, 2020]);
    expect(career.firstSeason).toBe(2020);
    expect(career.lastSeason).toBe(2021);
    expect(career.totalSeasons).toBe(2);
    expect(career.totalRaces).toBe(4);
    expect(career.totalWins).toBe(1);
    expect(career.totalPodiums).toBe(2);
    expect(career.totalFastestLaps).toBe(1);
    expect(career.seasons[0]).toEqual({
      season: 2021,
      races: 2,
      wins: 0,
      podiums: 1,
      poles: 0,
      fastestLaps: 1,
    });
  });

  it("counts poles per season and ignores non-pole qualifying rows", () => {
    const career = buildDriverCareer(
      driver,
      [{ race: makeRace(2020, 1), result: makeResult() }],
      [
        { race: makeRace(2020, 1), result: makePole(1) },
        { race: makeRace(2020, 2), result: makePole(2) },
        { race: makeRace(2021, 1), result: makePole(1) },
      ],
    );

    expect(career.totalPoles).toBe(2);
    expect(career.seasons[0]).toMatchObject({ season: 2021, poles: 1 });
    expect(career.seasons[1]).toMatchObject({ season: 2020, poles: 1 });
  });

  it("keeps a season that only has a pole", () => {
    const career = buildDriverCareer(
      driver,
      [],
      [{ race: makeRace(2019, 1), result: makePole(1) }],
    );

    expect(career.seasons).toEqual([
      {
        season: 2019,
        races: 0,
        wins: 0,
        podiums: 0,
        poles: 1,
        fastestLaps: 0,
      },
    ]);
    expect(career.firstSeason).toBe(2019);
    expect(career.lastSeason).toBe(2019);
  });

  it("returns empty totals when there is no data", () => {
    const career = buildDriverCareer(driver, [], []);

    expect(career.seasons).toEqual([]);
    expect(career.totalRaces).toBe(0);
    expect(career.totalSeasons).toBe(0);
    expect(career.firstSeason).toBeNull();
    expect(career.lastSeason).toBeNull();
  });
});
