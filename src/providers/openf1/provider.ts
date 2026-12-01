import type {
  HistoricalProvider,
  LiveProvider,
  LiveSession as ProviderLiveSession,
} from "../types";
import type { Season } from "@/domain";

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

export function createOpenF1Provider(): HistoricalProvider & LiveProvider {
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

    async getRaceResults(season: number, round: number) {
      return [];
    },

    async getQualifyingResults(season: number, round: number) {
      return [];
    },

    async getSprintResults(season: number, round: number) {
      return [];
    },

    async getDriverStandings(season: number, round: number) {
      return [];
    },

    async getConstructorStandings(season: number, round: number) {
      return [];
    },

    async getCurrentSession(): Promise<ProviderLiveSession | null> {
      const session = await liveClient.getCurrentSession();
      if (!session) {
        return null;
      }
      return {
        sessionKey: session.sessionKey,
        meetingKey: session.sessionKey,
        sessionName: "Unknown",
        sessionType: "unknown",
        year: session.sessionKey > 0 ? session.sessionKey : 0,
        status: "not_started",
        action: "",
      } as ProviderLiveSession;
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
}