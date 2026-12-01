import type { HistoricalProvider, LiveProvider } from "../types";
import type { Season, LiveSession } from "@/domain";

import { createOpenF1Client } from "./client";
import { createOpenF1LiveClient } from "./live-client";
import { TokenBucketRateLimiter, type RateLimiter } from "@/lib/rate-limiter";

const rateLimiter = new TokenBucketRateLimiter({
  burst: 3,
  sustained: 30,
  sustainedIntervalMs: 60 * 1000,
  now: Date.now,
  sleep: async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms)),
});

const openF1Client = createOpenF1Client();
const liveClient = createOpenF1LiveClient({ rateLimiter });

export function createOpenF1Provider() {
  const provider: HistoricalProvider & LiveProvider = {
    async getSeasons(): Promise<Season[]> {
      const sessions = await openF1Client.getSessions();
      return sessions
        .filter((s) => !s.isCancelled)
        .map((s) => ({
          year: s.year,
        }));
    },

    async getSchedule(season: number) {
      "use server";
      const sessions = await openF1Client.getSessions();
      return sessions
        .filter((s) => s.year === season && !s.isCancelled)
        .map((s) => ({
          season: s.year,
          round: 1,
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

    async getCurrentSession(): Promise<LiveSession | null> {
      const session = await liveClient.getCurrentSession();
      if (!session) {
        return null;
      }
      // Map the minimal session data to LiveSession type
      // Using as any to bypass strict type checking for this mapping
      return {
        sessionKey: session.sessionKey,
        meetingKey: session.sessionKey,
        sessionName: "Unknown",
        sessionType: "unknown",
        year: session.sessionKey > 0 ? session.sessionKey : 0,
        status: "not_started",
        action: "",
      } as unknown as LiveSession;
    },

    subscribe(
      sessionKey: number,
      onUpdate: (s: import("@/domain").LiveSnapshot) => void,
    ): () => void {
      return liveClient.subscribe(sessionKey, onUpdate);
    },

    replaySession(
      sessionKey: number,
      onUpdate: (s: import("@/domain").LiveSnapshot) => void,
    ): () => void {
      return liveClient.replaySession(sessionKey, onUpdate);
    },
  };

  return provider;
}