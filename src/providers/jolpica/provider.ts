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

import type {
  ChampionshipProgression,
  DriverCareer,
  DriverSeasonQualifying,
} from "@/domain";

import { buildDriverCareer } from "@/lib/career";
import {
  RECENT_CIRCUIT_EDITIONS,
  buildCircuitHistory,
  circuitEditionKey,
} from "@/lib/circuit-history";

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

    async getCircuitHistory(circuitId) {
      const [winnerRaces, poleRaces] = await Promise.all([
        client.getCircuitWinners(circuitId),
        client.getCircuitPoles(circuitId),
      ]);

      const winners = winnerRaces.flatMap((race) => {
        const mappedRace = mapRace(race);
        return race.Results.map(mapRaceResult)
          .filter((result) => result.position === 1)
          .map((result) => ({ race: mappedRace, result }));
      });

      const poles = poleRaces.flatMap((race) => {
        const mappedRace = mapRace(race);
        return race.QualifyingResults.map((result, index) =>
          mapQualifyingResult(result, index),
        )
          .filter((result) => result.position === 1)
          .map((result) => ({ race: mappedRace, result }));
      });

      const firstEntry = winners[0] ?? poles[0];
      if (firstEntry === undefined) {
        return null;
      }

      const recentWinners = [...winners]
        .sort(
          (left, right) =>
            right.race.season - left.race.season ||
            right.race.round - left.race.round,
        )
        .slice(0, RECENT_CIRCUIT_EDITIONS);

      const recentResultEntries = await Promise.all(
        recentWinners.map(async ({ race }) => {
          const resultRaces = await client.getRaceResults(
            race.season,
            race.round,
          );
          return [
            circuitEditionKey(race),
            resultRaces.flatMap((item) => item.Results.map(mapRaceResult)),
          ] as const;
        }),
      );

      return buildCircuitHistory({
        circuit: firstEntry.race.circuit,
        winners,
        poles,
        recentResults: new Map(recentResultEntries),
      });
    },

    async getDriverCareer(driverId): Promise<DriverCareer | null> {
      const [resultRaces, poleRaces] = await Promise.all([
        client.getDriverCareerResults(driverId),
        client.getDriverCareerPoles(driverId),
      ]);

      const results = resultRaces.flatMap((race) => {
        const mappedRace = mapRace(race);
        return race.Results.map((result) => ({
          race: mappedRace,
          result: mapRaceResult(result),
        }));
      });

      const poles = poleRaces.flatMap((race) => {
        const mappedRace = mapRace(race);
        return race.QualifyingResults.map((result, index) =>
          mapQualifyingResult(result, index),
        )
          .filter((result) => result.position === 1)
          .map((result) => ({ race: mappedRace, result }));
      });

      const driver = results[0]?.result.driver ?? poles[0]?.result.driver;
      if (driver === undefined) {
        return null;
      }

      return buildDriverCareer(driver, results, poles);
    },
  };
}
