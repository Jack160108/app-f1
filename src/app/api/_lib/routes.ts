import type { HistoricalProvider } from "@/providers";

import {
  handleRace,
  handleSchedule,
  handleSeasons,
  handleStandings,
} from "./handlers";

export type HistoricalProviderGetter = () => HistoricalProvider;

export interface SeasonRouteContext {
  params: Promise<{ season: string }>;
}

export interface RaceRouteContext {
  params: Promise<{ season: string; round: string }>;
}

export function createSeasonsRoute(getProvider: HistoricalProviderGetter) {
  return async (): Promise<Response> => {
    return handleSeasons(getProvider());
  };
}

export function createScheduleRoute(getProvider: HistoricalProviderGetter) {
  return async (
    _request: Request,
    context: SeasonRouteContext,
  ): Promise<Response> => {
    const { season } = await context.params;
    return handleSchedule(getProvider(), season);
  };
}

export function createRaceRoute(getProvider: HistoricalProviderGetter) {
  return async (
    _request: Request,
    context: RaceRouteContext,
  ): Promise<Response> => {
    const { season, round } = await context.params;
    return handleRace(getProvider(), season, round);
  };
}

export function createStandingsRoute(getProvider: HistoricalProviderGetter) {
  return async (
    _request: Request,
    context: SeasonRouteContext,
  ): Promise<Response> => {
    const { season } = await context.params;
    return handleStandings(getProvider(), season);
  };
}
