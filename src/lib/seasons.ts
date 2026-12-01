import type { Season } from "@/domain";

export function latestSeasonYear(seasons: readonly Season[]): number | null {
  return seasons.reduce<number | null>(
    (latest, season) =>
      latest === null || season.year > latest ? season.year : latest,
    null,
  );
}

export function sortSeasonsDescending(seasons: readonly Season[]): Season[] {
  return [...seasons].sort((left, right) => right.year - left.year);
}
