import { beforeEach, describe, expect, it } from "vitest";

import {
  FAVORITES_STORAGE_KEY,
  LEGACY_FAVORITES_STORAGE_KEY,
  MAX_FAVORITES,
  favoriteKey,
  getFavoritesSnapshot,
  isFavoriteInList,
  parseFavorites,
  readFavorites,
  toggleFavoriteInList,
  toggleStoredFavorite,
  writeFavorites,
  type Favorite,
} from "@/lib/favorites";

const verstappen: Favorite = {
  kind: "driver",
  id: "max_verstappen",
  label: "Max Verstappen",
  season: 2023,
  detail: "Red Bull Racing",
};

const redBull: Favorite = {
  kind: "constructor",
  id: "red_bull",
  label: "Red Bull",
  season: 2023,
};

beforeEach(() => {
  window.localStorage.clear();
});

describe("favorites parsing", () => {
  it("keeps valid entries, trims labels and drops invalid or duplicate ones", () => {
    const favorites = parseFavorites([
      { ...verstappen, label: "  Max Verstappen  " },
      { ...verstappen, detail: "duplicate" },
      { ...redBull },
      { kind: "team", id: "red_bull", label: "Red Bull", season: 2023 },
      { kind: "driver", id: "bad id", label: "Bad", season: 2023 },
      { kind: "driver", id: "old", label: "Old", season: 1949 },
      { kind: "driver", id: "empty", label: "   ", season: 2023 },
      null,
      "not an object",
    ]);

    expect(favorites).toEqual([verstappen, redBull]);
  });

  it("accepts objects wrapped in an items array and caps the list", () => {
    const many = Array.from({ length: MAX_FAVORITES + 5 }, (_, index) => ({
      kind: "driver" as const,
      id: `driver_${index}`,
      label: `Driver ${index}`,
      season: 2023,
    }));

    expect(parseFavorites({ items: many })).toHaveLength(MAX_FAVORITES);
  });
});

describe("favorites storage", () => {
  it("reads the legacy key and writes the current key", () => {
    window.localStorage.setItem(
      LEGACY_FAVORITES_STORAGE_KEY,
      JSON.stringify([verstappen]),
    );

    expect(readFavorites(window.localStorage)).toEqual([verstappen]);

    writeFavorites(window.localStorage, [redBull]);

    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify([redBull]),
    );
    expect(
      window.localStorage.getItem(LEGACY_FAVORITES_STORAGE_KEY),
    ).toBeNull();
  });

  it("returns an empty list for missing, invalid or unavailable storage", () => {
    expect(readFavorites(window.localStorage)).toEqual([]);
    expect(readFavorites(null)).toEqual([]);

    window.localStorage.setItem(FAVORITES_STORAGE_KEY, "{not json");
    expect(readFavorites(window.localStorage)).toEqual([]);

    expect(() => writeFavorites(null, [verstappen])).not.toThrow();
  });
});

describe("favorites toggling", () => {
  it("adds a favorite and persists it", () => {
    const next = toggleStoredFavorite(verstappen);

    expect(next).toEqual([verstappen]);
    expect(readFavorites(window.localStorage)).toEqual([verstappen]);
    expect(getFavoritesSnapshot()).toEqual({
      favorites: [verstappen],
      ready: true,
    });
  });

  it("removes an existing favorite and persists the removal", () => {
    toggleStoredFavorite(verstappen);
    const next = toggleStoredFavorite(verstappen);

    expect(next).toEqual([]);
    expect(readFavorites(window.localStorage)).toEqual([]);
  });

  it("ignores duplicates in the pure helpers", () => {
    const favorites = toggleFavoriteInList([], verstappen);

    expect(favorites).toEqual([verstappen]);
    expect(toggleFavoriteInList(favorites, verstappen)).toEqual([]);
    expect(isFavoriteInList(favorites, "driver", verstappen.id)).toBe(true);
    expect(isFavoriteInList(favorites, "constructor", verstappen.id)).toBe(
      false,
    );
    expect(favoriteKey("driver", verstappen.id)).toBe(
      `driver:${verstappen.id}`,
    );
  });
});
