const SEASON_PATTERN = /^\d{4}$/;
const ROUND_PATTERN = /^\d+$/;
const ENTITY_ID_PATTERN = /^[A-Za-z0-9_.-]+$/;

export const FIRST_SEASON = 1950;

export function parseSeasonValue(value: string): number | null {
  if (!SEASON_PATTERN.test(value)) {
    return null;
  }

  const season = Number(value);
  return season >= FIRST_SEASON ? season : null;
}

export function parseRoundValue(value: string): number | null {
  if (!ROUND_PATTERN.test(value)) {
    return null;
  }

  const round = Number(value);
  return Number.isSafeInteger(round) && round >= 1 ? round : null;
}

export function parseEntityId(value: string): string | null {
  if (!ENTITY_ID_PATTERN.test(value)) {
    return null;
  }

  return value;
}
