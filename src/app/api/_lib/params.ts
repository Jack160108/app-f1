import { ApiError } from "./api-error";

const SEASON_PATTERN = /^\d{4}$/;
const ROUND_PATTERN = /^\d+$/;

export function parseSeasonParam(value: string): number {
  if (!SEASON_PATTERN.test(value)) {
    throw new ApiError(
      400,
      "invalid_season",
      "Season must be a four-digit year",
    );
  }

  const season = Number(value);
  if (season < 1950) {
    throw new ApiError(400, "invalid_season", "Season must be 1950 or later");
  }
  return season;
}

export function parseRoundParam(value: string): number {
  if (!ROUND_PATTERN.test(value)) {
    throw new ApiError(
      400,
      "invalid_round",
      "Round must be a positive integer",
    );
  }

  const round = Number(value);
  if (!Number.isSafeInteger(round) || round < 1) {
    throw new ApiError(
      400,
      "invalid_round",
      "Round must be a positive integer",
    );
  }
  return round;
}
