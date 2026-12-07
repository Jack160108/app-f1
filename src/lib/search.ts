import type {
  ConstructorStanding,
  DriverStanding,
  Race,
  Season,
} from "@/domain";

export type SearchResultType = "driver" | "constructor" | "race" | "season";

export interface SearchResult {
  type: SearchResultType;
  id: string;
  label: string;
  href: string;
  detail?: string;
}

export interface SearchCandidate extends SearchResult {
  aliases: readonly string[];
}

export interface SearchSource {
  season: number;
  seasons: readonly Season[];
  races: readonly Race[];
  drivers: readonly DriverStanding[];
  constructors: readonly ConstructorStanding[];
}

const TYPE_WEIGHT: Record<SearchResultType, number> = {
  driver: 6,
  constructor: 5,
  race: 4,
  season: 3,
};

const DIACRITICS = /[\u0300-\u036f]/g;
const WHITESPACE = /\s+/;

export function normalizeSearchText(value: string): string {
  return value.normalize("NFD").replace(DIACRITICS, "").toLowerCase().trim();
}

function scoreField(
  field: string,
  query: string,
  tokens: readonly string[],
): number {
  if (field === query) {
    return 120;
  }
  if (field.startsWith(query)) {
    return 100;
  }
  if (field.split(WHITESPACE).some((word) => word.startsWith(query))) {
    return 85;
  }
  if (field.includes(query)) {
    return 65;
  }
  if (tokens.every((token) => field.includes(token))) {
    return 40;
  }
  return 0;
}

function scoreCandidate(
  query: string,
  tokens: readonly string[],
  candidate: SearchCandidate,
): number {
  const labelScore = scoreField(
    normalizeSearchText(candidate.label),
    query,
    tokens,
  );
  const aliasScore = candidate.aliases.reduce(
    (best, alias) =>
      Math.max(best, scoreField(normalizeSearchText(alias), query, tokens)),
    0,
  );
  const base = Math.max(labelScore * 2, aliasScore);
  return base === 0 ? 0 : base + TYPE_WEIGHT[candidate.type];
}

export function buildSearchCandidates(source: SearchSource): SearchCandidate[] {
  const candidates: SearchCandidate[] = [];

  for (const season of source.seasons) {
    candidates.push({
      type: "season",
      id: String(season.year),
      label: String(season.year),
      href: `/seasons/${season.year}`,
      aliases: [],
    });
  }

  for (const entry of source.drivers) {
    const { driver } = entry;
    const teams = entry.constructors.map((team) => team.name);

    candidates.push({
      type: "driver",
      id: driver.id,
      label: `${driver.firstName} ${driver.lastName}`.trim(),
      detail: teams.length > 0 ? teams.join(", ") : undefined,
      href: `/seasons/${source.season}/drivers/${encodeURIComponent(driver.id)}`,
      aliases: [
        driver.id.replaceAll("_", " "),
        driver.code ?? "",
        driver.number === null || driver.number === undefined
          ? ""
          : String(driver.number),
        ...teams,
      ],
    });
  }

  for (const entry of source.constructors) {
    const { constructor } = entry;

    candidates.push({
      type: "constructor",
      id: constructor.id,
      label: constructor.name,
      href: `/seasons/${source.season}/constructors/${encodeURIComponent(
        constructor.id,
      )}`,
      aliases: [
        constructor.id.replaceAll("_", " "),
        constructor.nationality ?? "",
      ],
    });
  }

  for (const race of source.races) {
    candidates.push({
      type: "race",
      id: `${race.season}-${race.round}`,
      label: race.name,
      detail: race.circuit.name,
      href: `/seasons/${race.season}/races/${race.round}`,
      aliases: [
        race.circuit.name,
        race.circuit.id.replaceAll("_", " "),
        race.circuit.locality ?? "",
        race.circuit.country,
      ],
    });
  }

  return candidates;
}

export function searchCandidates(
  query: string,
  candidates: readonly SearchCandidate[],
  limit = 20,
): SearchResult[] {
  const normalized = normalizeSearchText(query);
  const max = Math.max(0, Math.min(limit, 50));
  if (normalized === "" || max === 0) {
    return [];
  }

  const tokens = normalized.split(WHITESPACE).filter((token) => token !== "");
  const seen = new Set<string>();

  return candidates
    .map((candidate) => ({
      candidate,
      score: scoreCandidate(normalized, tokens, candidate),
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => {
      if (left.score !== right.score) {
        return right.score - left.score;
      }
      const byLabel = left.candidate.label.localeCompare(
        right.candidate.label,
        "en",
        { sensitivity: "base" },
      );
      return byLabel !== 0
        ? byLabel
        : left.candidate.type.localeCompare(right.candidate.type);
    })
    .filter((entry) => {
      const key = `${entry.candidate.type}:${entry.candidate.id}:${entry.candidate.href}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    })
    .slice(0, max)
    .map(({ candidate }) => ({
      type: candidate.type,
      id: candidate.id,
      label: candidate.label,
      href: candidate.href,
      ...(candidate.detail === undefined ? {} : { detail: candidate.detail }),
    }));
}
