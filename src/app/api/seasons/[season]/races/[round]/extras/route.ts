import { ApiError, apiErrorResponse } from "@/app/api/_lib/api-error";
import { cacheControlForSeason } from "@/app/api/_lib/cache-control";
import { parseRoundParam, parseSeasonParam } from "@/app/api/_lib/params";
import { jsonResponse } from "@/app/api/_lib/responses";
import {
  getHistoricalProvider,
  getOpenF1ExtrasProvider,
} from "@/providers";

interface RouteContext {
  params: Promise<{ season: string; round: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { season: seasonParam, round: roundParam } = await context.params;
    const season = parseSeasonParam(seasonParam);
    const round = parseRoundParam(roundParam);

    const historical = getHistoricalProvider();
    const schedule = await historical.getSchedule(season);
    const race = schedule.find((candidate) => candidate.round === round);
    if (race === undefined) {
      throw new ApiError(
        404,
        "race_not_found",
        `Race ${round} was not found in season ${season}`,
      );
    }

    const extras = await getOpenF1ExtrasProvider().getRaceExtras(
      season,
      race.date,
    );

    return jsonResponse(
      { season, round, extras },
      cacheControlForSeason(season),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
