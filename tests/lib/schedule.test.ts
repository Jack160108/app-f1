import { describe, expect, it } from "vitest";

import type { Race } from "@/domain";
import {
  findLatestRace,
  findNextRace,
  raceStartInstant,
  splitCountdown,
} from "@/lib/schedule";

function makeRace(overrides: Partial<Race> & Pick<Race, "round">): Race {
  return {
    season: 2026,
    name: `Round ${overrides.round}`,
    circuit: {
      id: `circuit-${overrides.round}`,
      name: `Circuit ${overrides.round}`,
      country: "Italy",
    },
    date: "2026-03-08",
    ...overrides,
  };
}

describe("raceStartInstant", () => {
  it("combines date and UTC time", () => {
    const instant = raceStartInstant(
      makeRace({ round: 1, date: "2026-03-08", time: "15:00:00Z" }),
    );
    expect(instant?.toISOString()).toBe("2026-03-08T15:00:00.000Z");
  });

  it("falls back to midnight UTC when the time is missing", () => {
    const instant = raceStartInstant(
      makeRace({ round: 1, date: "2026-03-08", time: null }),
    );
    expect(instant?.toISOString()).toBe("2026-03-08T00:00:00.000Z");
  });

  it("treats a time without a zone as UTC", () => {
    const instant = raceStartInstant(
      makeRace({ round: 1, date: "2026-03-08", time: "15:00:00" }),
    );
    expect(instant?.toISOString()).toBe("2026-03-08T15:00:00.000Z");
  });

  it("returns null for an invalid date", () => {
    expect(
      raceStartInstant(makeRace({ round: 1, date: "not-a-date" })),
    ).toBeNull();
  });
});

describe("findNextRace", () => {
  const races = [
    makeRace({ round: 1, date: "2026-03-08", time: "15:00:00Z" }),
    makeRace({ round: 2, date: "2026-03-15", time: "15:00:00Z" }),
    makeRace({ round: 3, date: "2026-03-22", time: "15:00:00Z" }),
  ];

  it("returns the soonest upcoming race", () => {
    const next = findNextRace(races, new Date("2026-03-10T12:00:00Z"));
    expect(next?.race.round).toBe(2);
    expect(next?.startsAt.toISOString()).toBe("2026-03-15T15:00:00.000Z");
  });

  it("ignores races that have already started", () => {
    const next = findNextRace(races, new Date("2026-03-15T15:00:01Z"));
    expect(next?.race.round).toBe(3);
  });

  it("returns null when the season is over", () => {
    expect(findNextRace(races, new Date("2026-04-01T00:00:00Z"))).toBeNull();
  });

  it("does not mutate the input order", () => {
    const snapshot = races.map((race) => race.round);
    findNextRace(races, new Date("2026-03-10T12:00:00Z"));
    expect(races.map((race) => race.round)).toEqual(snapshot);
  });
});

describe("findLatestRace", () => {
  it("returns the most recent race regardless of input order", () => {
    const latest = findLatestRace([
      makeRace({ round: 2, date: "2026-03-15", time: "15:00:00Z" }),
      makeRace({ round: 3, date: "2026-03-22", time: "15:00:00Z" }),
      makeRace({ round: 1, date: "2026-03-08", time: "15:00:00Z" }),
    ]);
    expect(latest?.race.round).toBe(3);
  });

  it("returns null for an empty calendar", () => {
    expect(findLatestRace([])).toBeNull();
  });
});

describe("splitCountdown", () => {
  it("splits a duration into days, hours, minutes and seconds", () => {
    expect(splitCountdown(90_061_000)).toEqual({
      days: 1,
      hours: 1,
      minutes: 1,
      seconds: 1,
    });
  });

  it("clamps negative durations to zero", () => {
    expect(splitCountdown(-5_000)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });
});
