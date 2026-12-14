import { z } from "zod";
import type { ZodError } from "zod";

import { createMemoryCache, type Cache, type CacheLookup } from "@/lib/cache";
import { createCacheTtlPolicy, type CacheTtlPolicy } from "@/lib/cache-ttl";
import type { HttpClient } from "@/lib/http";
import {
  CompositeRateLimiter,
  TokenBucketRateLimiter,
  type RateLimiter,
} from "@/lib/rate-limiter";

import {
  rawConstructorStandingsResponseSchema,
  rawDriverStandingsResponseSchema,
  rawLapsResponseSchema,
  rawPitStopsResponseSchema,
  rawQualifyingResponseSchema,
  rawResultsResponseSchema,
  rawScheduleResponseSchema,
  rawSeasonsResponseSchema,
  rawSprintResponseSchema,
  type RawConstructorStanding,
  type RawConstructorStandingsList,
  type RawDriverStanding,
  type RawDriverStandingsList,
  type RawLap,
  type RawPitStop,
  type RawQualifyingResult,
  type RawRace,
  type RawRaceWithQualifying,
  type RawRaceWithResults,
  type RawRaceWithSprint,
  type RawResult,
  type RawSeason,
} from "./schemas";

export const JOLPICA_BASE_URL = "https://api.jolpi.ca/ergast/f1/";
export const JOLPICA_USER_AGENT = "PITWALL/0.1.0";
export const JOLPICA_PER_SECOND_LIMIT = {
  burst: 1,
  sustained: 2,
  sustainedIntervalMs: 1000,
} as const;
export const JOLPICA_HOURLY_LIMIT = {
  burst: 500,
  sustained: 500,
  sustainedIntervalMs: 60 * 60 * 1000,
} as const;

export const JOLPICA_DRIVER_CAREER_TTL_MS = 6 * 60 * 60 * 1000;

export function createJolpicaRateLimiter(): RateLimiter {
  return new CompositeRateLimiter([
    new TokenBucketRateLimiter(JOLPICA_PER_SECOND_LIMIT),
    new TokenBucketRateLimiter(JOLPICA_HOURLY_LIMIT),
  ]);
}

const MAX_PAGE_SIZE = 100;

export interface JolpicaClientOptions {
  http: HttpClient;
  baseUrl?: string;
  rateLimiter?: RateLimiter;
  userAgent?: string;
  pageSize?: number;
  maxPages?: number;
  cache?: Cache | null;
  cacheTtl?: CacheTtlPolicy;
}

export interface JolpicaClient {
  getSeasons(): Promise<RawSeason[]>;
  getSchedule(season: number): Promise<RawRace[]>;
  getRaceResults(season: number, round: number): Promise<RawRaceWithResults[]>;
  getQualifyingResults(
    season: number,
    round: number,
  ): Promise<RawRaceWithQualifying[]>;
  getSprintResults(season: number, round: number): Promise<RawRaceWithSprint[]>;
  getLapTimes(season: number, round: number): Promise<RawLap[]>;
  getPitStops(season: number, round: number): Promise<RawPitStop[]>;
  getDriverStandings(
    season: number,
    round?: number,
  ): Promise<RawDriverStandingsList[]>;
  getConstructorStandings(
    season: number,
    round?: number,
  ): Promise<RawConstructorStandingsList[]>;
  getDriverSeasonResults(
    season: number,
    driverId: string,
  ): Promise<RawRaceWithResults[]>;
  getDriverSeasonQualifying(
    season: number,
    driverId: string,
  ): Promise<RawRaceWithQualifying[]>;
  getConstructorSeasonResults(
    season: number,
    constructorId: string,
  ): Promise<RawRaceWithResults[]>;
  getSeasonResults(season: number): Promise<RawRaceWithResults[]>;
  getSeasonSprintResults(season: number): Promise<RawRaceWithSprint[]>;
  getCircuitWinners(circuitId: string): Promise<RawRaceWithResults[]>;
  getCircuitPoles(circuitId: string): Promise<RawRaceWithQualifying[]>;
  getDriverCareerResults(driverId: string): Promise<RawRaceWithResults[]>;
  getDriverCareerPoles(driverId: string): Promise<RawRaceWithQualifying[]>;
}

export class JolpicaResponseError extends Error {
  readonly url: string;
  readonly zodError: ZodError;

  constructor(url: string, zodError: ZodError) {
    const details = zodError.issues
      .slice(0, 3)
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    super(
      `Invalid Jolpica response from ${url}${details ? ` (${details})` : ""}`,
    );
    this.name = "JolpicaResponseError";
    this.url = url;
    this.zodError = zodError;
  }
}

export class JolpicaPaginationError extends Error {
  constructor(url: string, maxPages: number) {
    super(`Pagination for ${url} exceeded ${maxPages} pages`);
    this.name = "JolpicaPaginationError";
  }
}

interface PageQuery {
  limit: number;
  offset: number;
}

interface PageMeta {
  limit: string;
  offset: string;
  total: string;
}

interface SeasonRoundKey {
  season: string;
  round?: string | null;
}

async function collectPages<TPage>(
  url: (query: PageQuery) => string,
  fetchPage: (pageUrl: string) => Promise<TPage>,
  getMeta: (page: TPage) => PageMeta,
  pageSize: number,
  maxPages: number,
): Promise<TPage[]> {
  const pages: TPage[] = [];
  let offset = 0;

  for (let index = 0; index < maxPages; index += 1) {
    const pageUrl = url({ limit: pageSize, offset });
    const page = await fetchPage(pageUrl);
    pages.push(page);

    const meta = getMeta(page);
    const total = Number(meta.total);
    const limit = Number(meta.limit);
    const pageOffset = Number(meta.offset);

    if (
      !Number.isFinite(total) ||
      !Number.isFinite(limit) ||
      !Number.isFinite(pageOffset)
    ) {
      throw new JolpicaPaginationError(pageUrl, maxPages);
    }
    if (total <= 0) {
      return pages;
    }

    offset = pageOffset + (limit > 0 ? limit : pageSize);
    if (offset >= total) {
      return pages;
    }
  }

  throw new JolpicaPaginationError(url({ limit: pageSize, offset }), maxPages);
}

function mergeBySeasonRound<TEntity extends SeasonRoundKey, TItem>(
  pages: TEntity[][],
  getItems: (entity: TEntity) => TItem[],
  withItems: (entity: TEntity, items: TItem[]) => TEntity,
): TEntity[] {
  const merged = new Map<string, TEntity>();

  for (const entities of pages) {
    for (const entity of entities) {
      const key = `${entity.season}:${entity.round ?? ""}`;
      const existing = merged.get(key);
      if (existing === undefined) {
        merged.set(key, withItems(entity, [...getItems(entity)]));
        continue;
      }
      merged.set(
        key,
        withItems(existing, [...getItems(existing), ...getItems(entity)]),
      );
    }
  }

  return [...merged.values()];
}

function assertSeason(season: number): void {
  if (!Number.isInteger(season) || season < 1950) {
    throw new RangeError(
      "season must be an integer greater than or equal to 1950",
    );
  }
}

function assertRound(round: number): void {
  if (!Number.isInteger(round) || round < 1) {
    throw new RangeError("round must be a positive integer");
  }
}

function assertEntityId(id: string, field: string): void {
  if (typeof id !== "string" || id.trim() === "") {
    throw new RangeError(`${field} must be a non-empty string`);
  }
}

export function createJolpicaClient(
  options: JolpicaClientOptions,
): JolpicaClient {
  const pageSize = options.pageSize ?? MAX_PAGE_SIZE;
  const maxPages = options.maxPages ?? 100;
  const userAgent = options.userAgent ?? JOLPICA_USER_AGENT;

  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new RangeError(
      `pageSize must be an integer between 1 and ${MAX_PAGE_SIZE}`,
    );
  }
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    throw new RangeError("maxPages must be a positive integer");
  }

  const configuredBaseUrl =
    options.baseUrl ?? process.env.JOLPICA_BASE_URL ?? JOLPICA_BASE_URL;
  const trimmedBaseUrl = configuredBaseUrl.trim();
  if (trimmedBaseUrl === "") {
    throw new RangeError("baseUrl must not be empty");
  }
  const baseUrl = trimmedBaseUrl.endsWith("/")
    ? trimmedBaseUrl
    : `${trimmedBaseUrl}/`;
  const rateLimiter = options.rateLimiter ?? createJolpicaRateLimiter();
  const cache =
    options.cache === undefined ? createMemoryCache() : options.cache;
  const cacheTtl = options.cacheTtl ?? createCacheTtlPolicy();

  async function readCached<TSchema extends z.ZodType>(
    url: string,
    schema: TSchema,
  ): Promise<z.output<TSchema> | null> {
    if (cache === null) {
      return null;
    }

    let lookup: CacheLookup;
    try {
      lookup = await cache.get(url);
    } catch {
      return null;
    }
    if (!lookup.hit) {
      return null;
    }

    const parsed = schema.safeParse(lookup.value);
    if (parsed.success) {
      return parsed.data;
    }

    await cache.delete(url).catch(() => undefined);
    return null;
  }

  async function request<TSchema extends z.ZodType>(
    url: string,
    schema: TSchema,
    ttlMs: number,
  ): Promise<z.output<TSchema>> {
    const cached = await readCached(url, schema);
    if (cached !== null) {
      return cached;
    }

    const payload = await options.http.getJson(url, {
      headers: { Accept: "application/json", "User-Agent": userAgent },
      beforeRequest: () => rateLimiter.acquire(),
    });
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new JolpicaResponseError(url, parsed.error);
    }

    if (cache !== null) {
      await cache.set(url, parsed.data, ttlMs).catch(() => undefined);
    }
    return parsed.data;
  }

  function paginatedUrl(path: string, query: PageQuery): string {
    const url = new URL(path);
    url.searchParams.set("limit", String(query.limit));
    url.searchParams.set("offset", String(query.offset));
    return url.toString();
  }

  return {
    async getSeasons() {
      const pages = await collectPages(
        (query) => paginatedUrl(`${baseUrl}seasons/`, query),
        (url) => request(url, rawSeasonsResponseSchema, cacheTtl.seasonsTtlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return pages.flatMap((page) => page.MRData.SeasonTable.Seasons);
    },

    async getSchedule(season) {
      assertSeason(season);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) => paginatedUrl(`${baseUrl}${season}/races/`, query),
        (url) => request(url, rawScheduleResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return pages.flatMap((page) => page.MRData.RaceTable.Races);
    },

    async getRaceResults(season, round) {
      assertSeason(season);
      assertRound(round);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) => paginatedUrl(`${baseUrl}${season}/${round}/results/`, query),
        (url) => request(url, rawResultsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getQualifyingResults(season, round) {
      assertSeason(season);
      assertRound(round);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) =>
          paginatedUrl(`${baseUrl}${season}/${round}/qualifying/`, query),
        (url) => request(url, rawQualifyingResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithQualifying, RawQualifyingResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.QualifyingResults,
        (race, QualifyingResults) => ({ ...race, QualifyingResults }),
      );
    },

    async getSprintResults(season, round) {
      assertSeason(season);
      assertRound(round);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) => paginatedUrl(`${baseUrl}${season}/${round}/sprint/`, query),
        (url) => request(url, rawSprintResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithSprint, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.SprintResults,
        (race, SprintResults) => ({ ...race, SprintResults }),
      );
    },

    async getLapTimes(season, round) {
      assertSeason(season);
      assertRound(round);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) => paginatedUrl(`${baseUrl}${season}/${round}/laps/`, query),
        (url) => request(url, rawLapsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return pages.flatMap((page) =>
        page.MRData.RaceTable.Races.flatMap((race) => race.Laps),
      );
    },

    async getPitStops(season, round) {
      assertSeason(season);
      assertRound(round);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const pages = await collectPages(
        (query) =>
          paginatedUrl(`${baseUrl}${season}/${round}/pitstops/`, query),
        (url) => request(url, rawPitStopsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return pages.flatMap((page) =>
        page.MRData.RaceTable.Races.flatMap((race) => race.PitStops),
      );
    },

    async getDriverStandings(season, round) {
      assertSeason(season);
      if (round !== undefined) {
        assertRound(round);
      }
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path =
        round === undefined
          ? `${baseUrl}${season}/driverstandings/`
          : `${baseUrl}${season}/${round}/driverstandings/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawDriverStandingsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawDriverStandingsList, RawDriverStanding>(
        pages.map((page) => page.MRData.StandingsTable.StandingsLists),
        (list) => list.DriverStandings,
        (list, DriverStandings) => ({ ...list, DriverStandings }),
      );
    },

    async getConstructorStandings(season, round) {
      assertSeason(season);
      if (round !== undefined) {
        assertRound(round);
      }
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path =
        round === undefined
          ? `${baseUrl}${season}/constructorstandings/`
          : `${baseUrl}${season}/${round}/constructorstandings/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawConstructorStandingsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<
        RawConstructorStandingsList,
        RawConstructorStanding
      >(
        pages.map((page) => page.MRData.StandingsTable.StandingsLists),
        (list) => list.ConstructorStandings,
        (list, ConstructorStandings) => ({ ...list, ConstructorStandings }),
      );
    },

    async getDriverSeasonResults(season, driverId) {
      assertSeason(season);
      assertEntityId(driverId, "driverId");
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path = `${baseUrl}${season}/drivers/${encodeURIComponent(driverId)}/results/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawResultsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getDriverSeasonQualifying(season, driverId) {
      assertSeason(season);
      assertEntityId(driverId, "driverId");
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path = `${baseUrl}${season}/drivers/${encodeURIComponent(driverId)}/qualifying/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawQualifyingResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithQualifying, RawQualifyingResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.QualifyingResults,
        (race, QualifyingResults) => ({ ...race, QualifyingResults }),
      );
    },

    async getConstructorSeasonResults(season, constructorId) {
      assertSeason(season);
      assertEntityId(constructorId, "constructorId");
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path = `${baseUrl}${season}/constructors/${encodeURIComponent(constructorId)}/results/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawResultsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getSeasonResults(season) {
      assertSeason(season);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path = `${baseUrl}${season}/results/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawResultsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getSeasonSprintResults(season) {
      assertSeason(season);
      const ttlMs = cacheTtl.ttlForSeason(season);
      const path = `${baseUrl}${season}/sprint/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawSprintResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithSprint, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.SprintResults,
        (race, SprintResults) => ({ ...race, SprintResults }),
      );
    },

    async getCircuitWinners(circuitId) {
      assertEntityId(circuitId, "circuitId");
      const ttlMs = cacheTtl.ttlForSeason(new Date().getUTCFullYear());
      const path = `${baseUrl}circuits/${encodeURIComponent(circuitId)}/results/1/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawResultsResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getCircuitPoles(circuitId) {
      assertEntityId(circuitId, "circuitId");
      const ttlMs = cacheTtl.ttlForSeason(new Date().getUTCFullYear());
      const path = `${baseUrl}circuits/${encodeURIComponent(circuitId)}/qualifying/1/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) => request(url, rawQualifyingResponseSchema, ttlMs),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithQualifying, RawQualifyingResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.QualifyingResults,
        (race, QualifyingResults) => ({ ...race, QualifyingResults }),
      );
    },

    async getDriverCareerResults(driverId) {
      assertEntityId(driverId, "driverId");
      const path = `${baseUrl}drivers/${encodeURIComponent(driverId)}/results/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) =>
          request(url, rawResultsResponseSchema, JOLPICA_DRIVER_CAREER_TTL_MS),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithResults, RawResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.Results,
        (race, Results) => ({ ...race, Results }),
      );
    },

    async getDriverCareerPoles(driverId) {
      assertEntityId(driverId, "driverId");
      const path = `${baseUrl}drivers/${encodeURIComponent(driverId)}/qualifying/1/`;
      const pages = await collectPages(
        (query) => paginatedUrl(path, query),
        (url) =>
          request(
            url,
            rawQualifyingResponseSchema,
            JOLPICA_DRIVER_CAREER_TTL_MS,
          ),
        (page) => page.MRData,
        pageSize,
        maxPages,
      );
      return mergeBySeasonRound<RawRaceWithQualifying, RawQualifyingResult>(
        pages.map((page) => page.MRData.RaceTable.Races),
        (race) => race.QualifyingResults,
        (race, QualifyingResults) => ({ ...race, QualifyingResults }),
      );
    },
  };
}
