import { describe, expect, it } from "vitest";

import { qualifyingResultSchema, raceResultSchema } from "@/domain";
import {
  JolpicaMappingError,
  mapQualifyingResult,
  mapRace,
  mapRaceResult,
  mapSeason,
} from "@/providers/jolpica/mapper";
import type {
  RawQualifyingResponse,
  RawQualifyingResult,
  RawRace,
  RawResult,
  RawResultsResponse,
  RawScheduleResponse,
} from "@/providers/jolpica/schemas";

import { loadFixture } from "../../helpers/http";

function firstRace(): RawRace {
  const fixture = loadFixture(
    "jolpica",
    "schedule-2023.json",
  ) as RawScheduleResponse;
  const race = fixture.MRData.RaceTable.Races[0];
  if (race === undefined) {
    throw new Error("schedule fixture has no races");
  }
  return race;
}

function firstResult(): RawResult {
  const fixture = loadFixture(
    "jolpica",
    "race-results-2023-01.json",
  ) as RawResultsResponse;
  const result = fixture.MRData.RaceTable.Races[0]?.Results[0];
  if (result === undefined) {
    throw new Error("results fixture has no results");
  }
  return result;
}

function firstQualifyingResult(): RawQualifyingResult {
  const fixture = loadFixture(
    "jolpica",
    "qualifying-2023-01.json",
  ) as RawQualifyingResponse;
  const result = fixture.MRData.RaceTable.Races[0]?.QualifyingResults[0];
  if (result === undefined) {
    throw new Error("qualifying fixture has no results");
  }
  return result;
}

describe("Jolpica mapper", () => {
  it("maps a race and its circuit", () => {
    const race = firstRace();

    expect(mapRace(race)).toMatchObject({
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
    });
  });

  it("keeps disqualification text and zero points", () => {
    const raw: RawResult = {
      ...firstResult(),
      position: "19",
      positionText: "D",
      points: "0",
      status: "Disqualified",
      Time: undefined,
      FastestLap: undefined,
    };

    const result = mapRaceResult(raw);

    expect(result).toMatchObject({
      position: 19,
      positionText: "D",
      status: "Disqualified",
      points: 0,
      time: null,
      fastestLap: null,
    });
    expect(raceResultSchema.safeParse(result).success).toBe(true);
  });

  it("falls back to an unknown status when the API omits or empties it", () => {
    const base = firstResult();

    expect(mapRaceResult({ ...base, status: undefined }).status).toBe(
      "Unknown",
    );
    expect(mapRaceResult({ ...base, status: "" }).status).toBe("Unknown");
  });

  it("drops driver codes that are not three characters", () => {
    const base = firstResult();
    const raw: RawResult = {
      ...base,
      Driver: { ...base.Driver, code: "VERSTAPPEN" },
    };

    expect(mapRaceResult(raw).driver.code).toBeNull();
  });

  it("treats invalid optional fastest lap values as missing", () => {
    const base = firstResult();
    const fastestLap = base.FastestLap;
    if (fastestLap === undefined) {
      throw new Error("expected a fastest lap in the fixture");
    }

    const result = mapRaceResult({
      ...base,
      FastestLap: { ...fastestLap, rank: "not-a-rank", lap: "0" },
    });

    expect(result.fastestLap?.rank).toBeNull();
    expect(result.fastestLap?.lap).toBeNull();
  });

  it("derives the qualifying position from the row order when missing", () => {
    const raw: RawQualifyingResult = {
      ...firstQualifyingResult(),
      position: undefined,
    };

    const result = mapQualifyingResult(raw, 4);

    expect(result.position).toBe(5);
    expect(qualifyingResultSchema.safeParse(result).success).toBe(true);
  });

  it("rejects a negative qualifying row index", () => {
    expect(() => mapQualifyingResult(firstQualifyingResult(), -1)).toThrow(
      JolpicaMappingError,
    );
  });

  it("rejects invalid required numbers and dates", () => {
    expect(() =>
      mapSeason({ season: "not-a-year", url: "https://example.test" }),
    ).toThrow(JolpicaMappingError);
    expect(() => mapRace({ ...firstRace(), round: "round-1" })).toThrow(
      JolpicaMappingError,
    );
    expect(() => mapRace({ ...firstRace(), date: "05/03/2023" })).toThrow(
      JolpicaMappingError,
    );
    expect(() => mapRaceResult({ ...firstResult(), points: "-1" })).toThrow(
      JolpicaMappingError,
    );
  });
});
