import type { HistoricalProvider } from "../types";

import type { JolpicaClient } from "./client";
import {
  mapConstructorStanding,
  mapDriverStanding,
  mapLapTimes,
  mapPitStop,
  mapQualifyingResult,
  mapRace,
  mapRaceResult,
  mapSeason,
} from "./mapper";

export function createJolpicaProvider(
  client: JolpicaClient,
): HistoricalProvider {
  return {
    async getSeasons() {
      const seasons = await client.getSeasons();
      return seasons.map(mapSeason);
    },

    async getSchedule(season) {
      const races = await client.getSchedule(season);
      return races.map(mapRace);
    },

    async getRaceResults(season, round) {
      const races = await client.getRaceResults(season, round);
      return races.flatMap((race) => race.Results.map(mapRaceResult));
    },

    async getQualifyingResults(season, round) {
      const races = await client.getQualifyingResults(season, round);
      return races.flatMap((race) =>
        race.QualifyingResults.map(mapQualifyingResult),
      );
    },

    async getSprintResults(season, round) {
      const races = await client.getSprintResults(season, round);
      return races.flatMap((race) => race.SprintResults.map(mapRaceResult));
    },

    async getLapTimes(season, round) {
      const laps = await client.getLapTimes(season, round);
      return laps.flatMap(mapLapTimes);
    },

    async getPitStops(season, round) {
      const pitStops = await client.getPitStops(season, round);
      return pitStops.map(mapPitStop);
    },

    async getDriverStandings(season, round) {
      const lists = await client.getDriverStandings(season, round);
      return lists.flatMap((list) =>
        list.DriverStandings.map(mapDriverStanding),
      );
    },

    async getConstructorStandings(season, round) {
      const lists = await client.getConstructorStandings(season, round);
      return lists.flatMap((list) =>
        list.ConstructorStandings.map(mapConstructorStanding),
      );
    },

    async getDriverSeasonResults(driverId, season) {
      const races = await client.getDriverSeasonResults(season, driverId);
      return races.flatMap((race) =>
        race.Results.map((result) => ({
          race: mapRace(race),
          result: mapRaceResult(result),
        })),
      );
    },

    async getConstructorSeasonResults(constructorId, season) {
      const races = await client.getConstructorSeasonResults(
        season,
        constructorId,
      );
      return races.map((race) => ({
        race: mapRace(race),
        results: race.Results.map(mapRaceResult),
      }));
    },
  };
}
