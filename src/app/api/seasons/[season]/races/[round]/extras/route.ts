import { ApiError, apiErrorResponse } from "@/app/api/_lib/api-error";
import { cacheControlForSeason } from "@/app/api/_lib/cache-control";
import { parseRoundParam, parseSeasonParam } from "@/app/api/_lib/params";
import { jsonResponse } from "@/app/api/_lib/responses";
import { HttpError } from "@/lib/http";
import { getHistoricalProvider, getOpenF1ExtrasProvider } from "@/providers";
import type { RaceExtras } from "@/providers/openf1/types";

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

    if (process.env.PITWALL_E2E_FIXTURES === "1") {
      return jsonResponse(
        { season, round, extras: null },
        cacheControlForSeason(season),
      );
    }

    let extras: RaceExtras | null;
    try {
      extras = await getOpenF1ExtrasProvider().getRaceExtras(season, race.date);
    } catch (error) {
      if (error instanceof HttpError && error.status === 401) {
        throw new ApiError(
          503,
          "upstream_auth_required",
          "OpenF1 blocks access to even historical data during a live session. Try again after the session ends; if you have an OpenF1 account, set OPENF1_USERNAME and OPENF1_PASSWORD in .env.local.",
        );
      }
      throw error;
    }

    return jsonResponse(
      { season, round, extras },
      cacheControlForSeason(season),
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
