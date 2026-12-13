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

export function parseEntityIdList(
  value: string | string[] | undefined,
): string[] | null {
  const raw = Array.isArray(value) ? value.join(",") : value;
  if (typeof raw !== "string" || raw.trim() === "") {
    return null;
  }

  const parts = raw.split(",").map((part) => part.trim());
  if (parts.some((part) => part === "")) {
    return null;
  }

  const ids = parts.map(parseEntityId);
  return ids.some((id) => id === null) ? null : (ids as string[]);
}

export function parseCompareDriverIds(
  value: string | string[] | undefined,
): [string, string] | null {
  const ids = parseEntityIdList(value);
  if (ids === null || ids.length !== 2 || ids[0] === ids[1]) {
    return null;
  }

  return [ids[0], ids[1]];
}
