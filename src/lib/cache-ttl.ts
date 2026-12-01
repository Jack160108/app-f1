export interface CacheTtlConfig {
  completedSeasonTtlMs: number;
  activeSeasonTtlMs: number;
  seasonsTtlMs: number;
}

export interface CacheTtlPolicy extends CacheTtlConfig {
  ttlForSeason(season: number): number;
}

export interface CacheTtlOptions extends Partial<CacheTtlConfig> {
  now?: () => number;
}

export const DEFAULT_CACHE_TTL_CONFIG: CacheTtlConfig = {
  completedSeasonTtlMs: 30 * 24 * 60 * 60 * 1000,
  activeSeasonTtlMs: 10 * 60 * 1000,
  seasonsTtlMs: 24 * 60 * 60 * 1000,
};

function assertTtl(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a finite number greater than 0`);
  }
}

export function createCacheTtlPolicy(
  options: CacheTtlOptions = {},
): CacheTtlPolicy {
  const config: CacheTtlConfig = {
    completedSeasonTtlMs:
      options.completedSeasonTtlMs ??
      DEFAULT_CACHE_TTL_CONFIG.completedSeasonTtlMs,
    activeSeasonTtlMs:
      options.activeSeasonTtlMs ?? DEFAULT_CACHE_TTL_CONFIG.activeSeasonTtlMs,
    seasonsTtlMs: options.seasonsTtlMs ?? DEFAULT_CACHE_TTL_CONFIG.seasonsTtlMs,
  };
  const now = options.now ?? Date.now;

  assertTtl(config.completedSeasonTtlMs, "completedSeasonTtlMs");
  assertTtl(config.activeSeasonTtlMs, "activeSeasonTtlMs");
  assertTtl(config.seasonsTtlMs, "seasonsTtlMs");

  return {
    ...config,

    ttlForSeason(season) {
      if (!Number.isInteger(season) || season < 1) {
        throw new RangeError("season must be a positive integer");
      }
      const currentSeason = new Date(now()).getUTCFullYear();
      return season < currentSeason
        ? config.completedSeasonTtlMs
        : config.activeSeasonTtlMs;
    },
  };
}
