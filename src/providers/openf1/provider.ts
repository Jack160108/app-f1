import type { HistoricalProvider } from "../types";
import type { Season } from "@/domain";

import { createOpenF1Client } from "./client";
import { mapSession } from "./mapper";

export function createOpenF1Provider(): HistoricalProvider {
  const openF1Client = createOpenF1Client();

  return {
    async getSeasons(): Promise<Season[]> {
      const sessions = await openF1Client.getSessions();
      return sessions
        .filter((s) => !s.isCancelled)
        .map((s) => ({
          year: s.year,
        }));
    },

    async getSchedule(season: number) {
      const sessions = await openF1Client.getSessions();
      return sessions
        .filter((s) => s.year === season && !s.isCancelled)
        .map((s) => ({
          season: s.year,
          round: 1, // OpenF1 doesn't have a simple round number, simplify
          name: s.sessionName,
          circuit: {
            id: String(s.circuitKey),
            name: s.sessionName,
            locality: "",
            country: s.countryCode?.substring(0, 2) ?? "",
          },
          date: s.dateStart,
          time: "",
        }));
    },

    async getRaceResults(season, round) {
      return [];
    },

    async getQualifyingResults(season, round) {
      return [];
    },

    async getSprintResults(season, round) {
      return [];
    },

    async getDriverStandings(season, round) {
      return [];
    },

    async getConstructorStandings(season, round) {
      return [];
    },
  };
}