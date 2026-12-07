export const SEASONS_CACHE_CONTROL =
  "public, max-age=3600, stale-while-revalidate=86400";

export const SEARCH_CACHE_CONTROL =
  "public, max-age=60, stale-while-revalidate=300";

const COMPLETED_SEASON_CACHE_CONTROL =
  "public, max-age=86400, stale-while-revalidate=604800";

const ACTIVE_SEASON_CACHE_CONTROL =
  "public, max-age=600, stale-while-revalidate=60";

export function cacheControlForSeason(season: number): string {
  const currentSeason = new Date().getUTCFullYear();
  return season < currentSeason
    ? COMPLETED_SEASON_CACHE_CONTROL
    : ACTIVE_SEASON_CACHE_CONTROL;
}
