import { unstable_cache } from "next/cache";

import { getHistoricalProvider } from "@/providers";

import type { ChampionshipProgression } from "@/domain";

const DAY_IN_SECONDS = 24 * 60 * 60;

export const COMPLETED_SEASON_PROGRESSION_REVALIDATE = 30 * DAY_IN_SECONDS;
export const ACTIVE_SEASON_PROGRESSION_REVALIDATE = 10 * 60;

export function isActiveSeason(
  season: number,
  now: Date = new Date(),
): boolean {
  return season >= now.getUTCFullYear();
}

const getCompletedSeasonProgression = unstable_cache(
  async (season: number): Promise<ChampionshipProgression> =>
    getHistoricalProvider().getSeasonProgression(season),
  ["season-progression", "completed"],
  {
    revalidate: COMPLETED_SEASON_PROGRESSION_REVALIDATE,
    tags: ["season-progression"],
  },
);

const getActiveSeasonProgression = unstable_cache(
  async (season: number): Promise<ChampionshipProgression> =>
    getHistoricalProvider().getSeasonProgression(season),
  ["season-progression", "active"],
  {
    revalidate: ACTIVE_SEASON_PROGRESSION_REVALIDATE,
    tags: ["season-progression"],
  },
);

export function getCachedSeasonProgression(
  season: number,
): Promise<ChampionshipProgression> {
  return isActiveSeason(season)
    ? getActiveSeasonProgression(season)
    : getCompletedSeasonProgression(season);
}
