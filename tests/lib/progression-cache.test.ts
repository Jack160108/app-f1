import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  calls: [] as Array<{
    keyParts: string[];
    options: { revalidate?: number | false; tags?: string[] };
  }>,
  providerCalls: 0,
  store: new Map<string, unknown>(),
}));

vi.mock("next/cache", () => ({
  unstable_cache: (
    fn: (...args: unknown[]) => Promise<unknown>,
    keyParts: string[],
    options: { revalidate?: number | false; tags?: string[] },
  ) => {
    state.calls.push({ keyParts, options });
    return async (...args: unknown[]): Promise<unknown> => {
      const key = JSON.stringify([keyParts, args]);
      if (state.store.has(key)) {
        return state.store.get(key);
      }
      const value = await fn(...args);
      state.store.set(key, value);
      return value;
    };
  },
}));

vi.mock("@/providers", () => ({
  getHistoricalProvider: () => ({
    getSeasonProgression: async (season: number) => {
      state.providerCalls += 1;
      return { season, totalRounds: 0, drivers: [], constructors: [] };
    },
  }),
}));

import {
  ACTIVE_SEASON_PROGRESSION_REVALIDATE,
  COMPLETED_SEASON_PROGRESSION_REVALIDATE,
  getCachedSeasonProgression,
  isActiveSeason,
} from "@/lib/progression-cache";

beforeEach(() => {
  state.providerCalls = 0;
  state.store.clear();
});

describe("isActiveSeason", () => {
  it("treats the current UTC year and later as active", () => {
    const now = new Date("2026-01-01T00:00:00Z");

    expect(isActiveSeason(2025, now)).toBe(false);
    expect(isActiveSeason(2026, now)).toBe(true);
    expect(isActiveSeason(2027, now)).toBe(true);
  });
});

describe("getCachedSeasonProgression", () => {
  it("configures the completed and active cache lifetimes", () => {
    expect(state.calls).toHaveLength(2);
    expect(state.calls[0]?.options.revalidate).toBe(
      COMPLETED_SEASON_PROGRESSION_REVALIDATE,
    );
    expect(state.calls[1]?.options.revalidate).toBe(
      ACTIVE_SEASON_PROGRESSION_REVALIDATE,
    );
    expect(state.calls[0]?.options.tags).toContain("season-progression");
    expect(state.calls[1]?.options.tags).toContain("season-progression");
  });

  it("reuses a completed season entry across calls", async () => {
    const season = new Date().getUTCFullYear() - 1;

    const first = await getCachedSeasonProgression(season);
    const second = await getCachedSeasonProgression(season);

    expect(first).toEqual(second);
    expect(first.season).toBe(season);
    expect(state.providerCalls).toBe(1);
  });

  it("uses the active cache for the current season", async () => {
    const season = new Date().getUTCFullYear();
    const result = await getCachedSeasonProgression(season);

    expect(result.season).toBe(season);
    expect(state.providerCalls).toBe(1);
  });

  it("keeps completed and active seasons in separate entries", async () => {
    const current = new Date().getUTCFullYear();

    await getCachedSeasonProgression(current - 1);
    await getCachedSeasonProgression(current);

    expect(state.providerCalls).toBe(2);
  });
});
