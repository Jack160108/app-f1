import { describe, expect, it } from "vitest";

import {
  DEFAULT_CACHE_TTL_CONFIG,
  createCacheTtlPolicy,
} from "@/lib/cache-ttl";

const JUNE_2026 = Date.UTC(2026, 5, 1);

describe("createCacheTtlPolicy", () => {
  it("caches completed seasons for much longer than the active season", () => {
    const policy = createCacheTtlPolicy({ now: () => JUNE_2026 });

    expect(policy.ttlForSeason(2023)).toBe(
      DEFAULT_CACHE_TTL_CONFIG.completedSeasonTtlMs,
    );
    expect(policy.ttlForSeason(2025)).toBe(
      DEFAULT_CACHE_TTL_CONFIG.completedSeasonTtlMs,
    );
    expect(policy.ttlForSeason(2026)).toBe(
      DEFAULT_CACHE_TTL_CONFIG.activeSeasonTtlMs,
    );
  });

  it("treats future seasons as short-lived because schedules may change", () => {
    const policy = createCacheTtlPolicy({ now: () => JUNE_2026 });

    expect(policy.ttlForSeason(2027)).toBe(
      DEFAULT_CACHE_TTL_CONFIG.activeSeasonTtlMs,
    );
  });

  it("exposes the seasons endpoint TTL", () => {
    const policy = createCacheTtlPolicy({ now: () => JUNE_2026 });

    expect(policy.seasonsTtlMs).toBe(DEFAULT_CACHE_TTL_CONFIG.seasonsTtlMs);
  });

  it("accepts custom TTLs", () => {
    const policy = createCacheTtlPolicy({
      now: () => JUNE_2026,
      completedSeasonTtlMs: 11,
      activeSeasonTtlMs: 22,
      seasonsTtlMs: 33,
    });

    expect(policy.ttlForSeason(2000)).toBe(11);
    expect(policy.ttlForSeason(2026)).toBe(22);
    expect(policy.seasonsTtlMs).toBe(33);
  });

  it("rejects invalid TTLs and seasons", () => {
    expect(() => createCacheTtlPolicy({ activeSeasonTtlMs: 0 })).toThrow(
      RangeError,
    );
    expect(() =>
      createCacheTtlPolicy({ completedSeasonTtlMs: Number.NaN }),
    ).toThrow(RangeError);
    expect(() => createCacheTtlPolicy({ seasonsTtlMs: -1 })).toThrow(
      RangeError,
    );

    const policy = createCacheTtlPolicy();
    expect(() => policy.ttlForSeason(0)).toThrow(RangeError);
    expect(() => policy.ttlForSeason(2023.5)).toThrow(RangeError);
  });
});
