import { describe, expect, it } from "vitest";

import type {
  ConstructorStanding,
  DriverStanding,
  Race,
  Season,
} from "@/domain";
import {
  buildSearchCandidates,
  normalizeSearchText,
  searchCandidates,
} from "@/lib/search";

const seasons: Season[] = [{ year: 2023 }, { year: 2022 }];

const driver = {
  id: "max_verstappen",
  number: 1,
  code: "VER",
  firstName: "Max",
  lastName: "Verstappen",
  nationality: "Dutch",
};

const teammate = {
  id: "perez",
  number: 11,
  code: "PER",
  firstName: "Sergio",
  lastName: "Pérez",
  nationality: "Mexican",
};

const redBull = {
  id: "red_bull",
  name: "Red Bull Racing",
  nationality: "Austrian",
};

const ferrari = {
  id: "ferrari",
  name: "Ferrari",
  nationality: "Italian",
};

const drivers: DriverStanding[] = [
  { position: 1, points: 575, wins: 19, driver, constructors: [redBull] },
  {
    position: 2,
    points: 285,
    wins: 2,
    driver: teammate,
    constructors: [redBull],
  },
];

const constructors: ConstructorStanding[] = [
  { position: 1, points: 860, wins: 21, constructor: redBull },
  { position: 3, points: 406, wins: 0, constructor: ferrari },
];

const race: Race = {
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
};

const candidates = buildSearchCandidates({
  season: 2023,
  seasons,
  races: [race],
  drivers,
  constructors,
});

describe("normalizeSearchText", () => {
  it("lowercases, trims and strips diacritics", () => {
    expect(normalizeSearchText("  Pérez  ")).toBe("perez");
    expect(normalizeSearchText("Red Bull")).toBe("red bull");
  });
});

describe("searchCandidates", () => {
  it("returns an empty list for an empty query", () => {
    expect(searchCandidates("", candidates)).toEqual([]);
    expect(searchCandidates("   ", candidates)).toEqual([]);
  });

  it("finds drivers by name, code and number", () => {
    const byName = searchCandidates("verstappen", candidates);
    expect(byName[0]).toMatchObject({
      type: "driver",
      id: "max_verstappen",
      label: "Max Verstappen",
      href: "/seasons/2023/drivers/max_verstappen",
    });

    expect(searchCandidates("VER", candidates)[0]?.id).toBe("max_verstappen");
    expect(searchCandidates("11", candidates)[0]?.id).toBe("perez");
  });

  it("matches diacritics and ranks teams above driver aliases", () => {
    expect(searchCandidates("perez", candidates)[0]?.id).toBe("perez");

    const byTeam = searchCandidates("red bull", candidates);
    expect(byTeam[0]).toMatchObject({
      type: "constructor",
      id: "red_bull",
      href: "/seasons/2023/constructors/red_bull",
    });
  });

  it("finds races and seasons with their routes", () => {
    expect(searchCandidates("bahrain", candidates)[0]).toMatchObject({
      type: "race",
      label: "Bahrain Grand Prix",
      href: "/seasons/2023/races/1",
    });
    expect(searchCandidates("2022", candidates)[0]).toMatchObject({
      type: "season",
      id: "2022",
      href: "/seasons/2022",
    });
  });

  it("returns no results when nothing matches", () => {
    expect(searchCandidates("williams", candidates)).toEqual([]);
  });

  it("respects the result limit", () => {
    expect(searchCandidates("a", candidates, 2)).toHaveLength(2);
    expect(searchCandidates("a", candidates, 0)).toEqual([]);
  });
});
