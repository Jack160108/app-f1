import {
  constructorStandingSchema,
  driverStandingSchema,
  pitStopSchema,
  qualifyingResultSchema,
  raceResultSchema,
  raceSchema,
  seasonSchema,
  sprintResultSchema,
} from "@/domain";
import type { HistoricalProvider } from "@/providers";
import { buildSearchCandidates, searchCandidates } from "@/lib/search";
import { latestSeasonYear } from "@/lib/seasons";

import { ApiError, apiErrorResponse } from "./api-error";
import {
  SEARCH_CACHE_CONTROL,
  SEASONS_CACHE_CONTROL,
  cacheControlForSeason,
} from "./cache-control";
import { parseRoundParam, parseSeasonParam } from "./params";
import { jsonResponse } from "./responses";

const MAX_SEARCH_QUERY_LENGTH = 80;

export async function handleSeasons(
  provider: HistoricalProvider,
): Promise<Response> {
  try {
    const seasons = seasonSchema.array().parse(await provider.getSeasons());
    return jsonResponse({ seasons }, SEASONS_CACHE_CONTROL);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function handleSchedule(
  provider: HistoricalProvider,
  seasonParam: string,
): Promise<Response> {
  try {
    const season = parseSeasonParam(seasonParam);
    const races = raceSchema.array().parse(await provider.getSchedule(season));
    if (races.length === 0) {
      throw new ApiError(
        404,
        "season_not_found",
        `No schedule found for season ${season}`,
      );
    }

    return jsonResponse({ season, races }, cacheControlForSeason(season));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function handleRace(
  provider: HistoricalProvider,
  seasonParam: string,
  roundParam: string,
): Promise<Response> {
  try {
    const season = parseSeasonParam(seasonParam);
    const round = parseRoundParam(roundParam);

    const schedule = raceSchema
      .array()
      .parse(await provider.getSchedule(season));
    const race = schedule.find((candidate) => candidate.round === round);
    if (race === undefined) {
      throw new ApiError(
        404,
        "race_not_found",
        `Race ${round} was not found in season ${season}`,
      );
    }

    const [results, qualifying, sprint] = await Promise.all([
      provider.getRaceResults(season, round),
      provider.getQualifyingResults(season, round),
      provider.getSprintResults(season, round),
    ]);

    return jsonResponse(
      {
        race,
        results: raceResultSchema.array().parse(results),
        qualifying: qualifyingResultSchema.array().parse(qualifying),
        sprint: sprintResultSchema.array().parse(sprint),
      },
      cacheControlForSeason(season),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function handleStandings(
  provider: HistoricalProvider,
  seasonParam: string,
  roundParam?: string,
): Promise<Response> {
  try {
    const season = parseSeasonParam(seasonParam);
    const round =
      roundParam === undefined || roundParam === ""
        ? undefined
        : parseRoundParam(roundParam);
    const [drivers, constructors] = await Promise.all([
      provider.getDriverStandings(season, round),
      provider.getConstructorStandings(season, round),
    ]);

    if (drivers.length === 0 && constructors.length === 0) {
      throw new ApiError(
        404,
        "season_not_found",
        `No standings found for season ${season}`,
      );
    }

    return jsonResponse(
      {
        season,
        drivers: driverStandingSchema.array().parse(drivers),
        constructors: constructorStandingSchema.array().parse(constructors),
      },
      cacheControlForSeason(season),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function handleSearch(
  provider: HistoricalProvider,
  queryParam: string,
): Promise<Response> {
  try {
    const query = queryParam.trim();
    if (query.length > MAX_SEARCH_QUERY_LENGTH) {
      throw new ApiError(
        400,
        "invalid_query",
        `Search query must be ${MAX_SEARCH_QUERY_LENGTH} characters or fewer`,
      );
    }

    if (query === "") {
      return jsonResponse(
        { query, season: null, results: [] },
        SEARCH_CACHE_CONTROL,
      );
    }

    const seasons = seasonSchema.array().parse(await provider.getSeasons());
    const season = latestSeasonYear(seasons);

    if (season === null) {
      return jsonResponse({ query, season, results: [] }, SEARCH_CACHE_CONTROL);
    }

    const [races, drivers, constructors] = await Promise.all([
      provider.getSchedule(season),
      provider.getDriverStandings(season),
      provider.getConstructorStandings(season),
    ]);

    const candidates = buildSearchCandidates({
      season,
      seasons,
      races: raceSchema.array().parse(races),
      drivers: driverStandingSchema.array().parse(drivers),
      constructors: constructorStandingSchema.array().parse(constructors),
    });

    return jsonResponse(
      { query, season, results: searchCandidates(query, candidates) },
      SEARCH_CACHE_CONTROL,
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function handleRaceTiming(
  provider: HistoricalProvider,
  seasonParam: string,
  roundParam: string,
): Promise<Response> {
  try {
    const season = parseSeasonParam(seasonParam);
    const round = parseRoundParam(roundParam);

    const pitStops = await provider.getPitStops(season, round);

    return jsonResponse(
      {
        season,
        round,
        pitStops: pitStopSchema.array().parse(pitStops),
      },
      cacheControlForSeason(season),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
