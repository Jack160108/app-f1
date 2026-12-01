import { describe, expect, it } from "vitest";

import { latestSeasonYear, sortSeasonsDescending } from "@/lib/seasons";

describe("latestSeasonYear", () => {
  it("returns the most recent season", () => {
    expect(
      latestSeasonYear([{ year: 1950 }, { year: 2026 }, { year: 1994 }]),
    ).toBe(2026);
  });

  it("returns the only available season", () => {
    expect(latestSeasonYear([{ year: 2023 }])).toBe(2023);
  });

  it("returns null when no seasons are available", () => {
    expect(latestSeasonYear([])).toBeNull();
  });
});

describe("sortSeasonsDescending", () => {
  it("sorts seasons from newest to oldest without mutating the input", () => {
    const seasons = [{ year: 1950 }, { year: 2026 }, { year: 1994 }];

    expect(sortSeasonsDescending(seasons).map((season) => season.year)).toEqual(
      [2026, 1994, 1950],
    );
    expect(seasons.map((season) => season.year)).toEqual([1950, 2026, 1994]);
  });
});
