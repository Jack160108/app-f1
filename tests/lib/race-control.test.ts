import { describe, expect, it } from "vitest";

import {
  EMPTY_RACE_CONTROL_FILTER,
  filterRaceControlEntries,
  getRaceControlFilterOptions,
  isRaceControlFilterActive,
  raceControlFlagClasses,
  type RaceControlEntry,
} from "@/lib/race-control";

function makeEntry(
  overrides: Partial<RaceControlEntry> & Pick<RaceControlEntry, "id">,
): RaceControlEntry {
  return {
    date: "2024-05-19T13:00:00",
    lap: 10,
    category: "Flag",
    flag: null,
    scope: null,
    driver: null,
    sector: null,
    status: null,
    message: "Track clear",
    ...overrides,
  };
}

const entries: RaceControlEntry[] = [
  makeEntry({
    id: "1",
    lap: 1,
    category: "Drs",
    status: "DISABLED",
    message: "DRS DISABLED",
  }),
  makeEntry({
    id: "2",
    lap: 12,
    category: "SafetyCar",
    flag: "YELLOW",
    scope: "Track",
    message: "SAFETY CAR DEPLOYED",
  }),
  makeEntry({
    id: "3",
    lap: 13,
    category: "Flag",
    flag: "RED",
    scope: "Sector",
    driver: "VER",
    message: "RED FLAG FOR CAR 1 (VER)",
  }),
  makeEntry({
    id: "4",
    lap: 20,
    category: "SafetyCar",
    flag: "GREEN",
    message: "TRACK CLEAR",
  }),
];

describe("getRaceControlFilterOptions", () => {
  it("returns distinct sorted categories, flags and drivers", () => {
    expect(getRaceControlFilterOptions(entries)).toEqual({
      categories: ["Drs", "Flag", "SafetyCar"],
      flags: ["GREEN", "RED", "YELLOW"],
      drivers: ["VER"],
    });
  });

  it("ignores empty, blank and null values", () => {
    expect(
      getRaceControlFilterOptions([
        makeEntry({ id: "a", category: null, flag: null, driver: null }),
        makeEntry({ id: "b", category: "  ", flag: "", driver: " " }),
      ]),
    ).toEqual({ categories: [], flags: [], drivers: [] });
  });
});

describe("filterRaceControlEntries", () => {
  it("returns every entry when the filter is empty", () => {
    expect(
      filterRaceControlEntries(entries, EMPTY_RACE_CONTROL_FILTER),
    ).toEqual(entries);
  });

  it("filters by category, flag and driver case-insensitively", () => {
    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        category: "safetycar",
      }).map((entry) => entry.id),
    ).toEqual(["2", "4"]);

    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        flag: "red",
      }).map((entry) => entry.id),
    ).toEqual(["3"]);

    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        driver: "ver",
      }).map((entry) => entry.id),
    ).toEqual(["3"]);
  });

  it("combines filters", () => {
    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        category: "SafetyCar",
        flag: "YELLOW",
      }).map((entry) => entry.id),
    ).toEqual(["2"]);
  });

  it("searches across message and metadata", () => {
    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        query: "car 1",
      }).map((entry) => entry.id),
    ).toEqual(["3"]);

    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        query: "sector",
      }).map((entry) => entry.id),
    ).toEqual(["3"]);

    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        query: "disabled",
      }).map((entry) => entry.id),
    ).toEqual(["1"]);
  });

  it("returns the last N matched entries while preserving order", () => {
    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        limit: 2,
      }).map((entry) => entry.id),
    ).toEqual(["3", "4"]);
  });

  it("returns an empty list when nothing matches", () => {
    expect(
      filterRaceControlEntries(entries, {
        ...EMPTY_RACE_CONTROL_FILTER,
        query: "nonexistent",
      }),
    ).toEqual([]);
  });
});

describe("isRaceControlFilterActive", () => {
  it("detects every active filter", () => {
    expect(isRaceControlFilterActive(EMPTY_RACE_CONTROL_FILTER)).toBe(false);
    expect(
      isRaceControlFilterActive({
        ...EMPTY_RACE_CONTROL_FILTER,
        query: "   ",
      }),
    ).toBe(false);
    expect(
      isRaceControlFilterActive({ ...EMPTY_RACE_CONTROL_FILTER, driver: "VER" }),
    ).toBe(true);
    expect(
      isRaceControlFilterActive({ ...EMPTY_RACE_CONTROL_FILTER, limit: 50 }),
    ).toBe(true);
  });
});

describe("raceControlFlagClasses", () => {
  it("maps flag families to badge classes", () => {
    expect(raceControlFlagClasses("YELLOW")).toContain("amber");
    expect(raceControlFlagClasses("Double Yellow")).toContain("amber");
    expect(raceControlFlagClasses("RED")).toContain("red");
    expect(raceControlFlagClasses("GREEN")).toContain("emerald");
    expect(raceControlFlagClasses("BLUE")).toContain("blue");
    expect(raceControlFlagClasses("CHEQUERED")).toContain("zinc");
    expect(raceControlFlagClasses("UNKNOWN")).toBe(
      "bg-surface-muted text-muted",
    );
  });
});
