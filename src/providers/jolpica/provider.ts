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
  parsePositiveInteger,
} from "./mapper";

import type { ChampionshipProgression, DriverSeasonQualifying } from "@/domain";

import { buildProgression, type ProgressionRound } from "./progression";
import type { RawRaceWithSprint } from "./schemas";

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

    async getDriverSeasonQualifying(driverId, season) {
      const races = await client.getDriverSeasonQualifying(season, driverId);
      return races.flatMap((race) => {
        const mappedRace = mapRace(race);
        return race.QualifyingResults.map<DriverSeasonQualifying>(
          (result, index) => ({
            race: mappedRace,
            result: mapQualifyingResult(result, index),
          }),
        );
      });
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

    async getSeasonProgression(season): Promise<ChampionshipProgression> {
      const [schedule, raceResults, sprintResults] = await Promise.all([
        client.getSchedule(season),
        client.getSeasonResults(season),
        season >= 2021
          ? client.getSeasonSprintResults(season)
          : Promise.resolve<RawRaceWithSprint[]>([]),
      ]);

      const rounds: ProgressionRound[] = [];

      for (const race of raceResults) {
        rounds.push({
          round: parsePositiveInteger(race.round, "round"),
          results: race.Results.map(mapRaceResult),
        });
      }

      for (const race of sprintResults) {
        rounds.push({
          round: parsePositiveInteger(race.round, "round"),
          results: race.SprintResults.map(mapRaceResult),
        });
      }

      const { drivers, constructors } = buildProgression(rounds);

      return {
        season,
        totalRounds: schedule.length,
        drivers,
        constructors,
      };
    },
  };
}
