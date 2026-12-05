import { createMemoryCache, type Cache } from "@/lib/cache";

import { createOpenF1Client, type OpenF1Client } from "./client";
import {
  mapDriver,
  mapInterval,
  mapLap,
  mapOvertake,
  mapPitStop,
  mapPosition,
  mapRaceControl,
  mapSession,
  mapSessionResult,
  mapStint,
  mapTeamRadio,
  mapWeather,
} from "./mapper";
import type { RaceExtras } from "./types";
import type { RawOpenF1Session } from "./schemas";

export interface OpenF1ExtrasProvider {
  getRaceExtras(season: number, raceDate: string): Promise<RaceExtras | null>;
}

export interface OpenF1ExtrasProviderOptions {
  client?: OpenF1Client;
  cache?: Cache | null;
  now?: () => number;
}

const COMPLETED_SEASON_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CURRENT_SEASON_TTL_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string): number | null {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function pickRaceSession(
  sessions: readonly RawOpenF1Session[],
  raceDate: string,
): RawOpenF1Session | null {
  const target = parseDate(`${raceDate}T00:00:00Z`);
  if (target === null) {
    return null;
  }

  let best: { session: RawOpenF1Session; distance: number } | null = null;

  for (const session of sessions) {
    if (
      session.is_cancelled === true ||
      session.session_type.toLowerCase() !== "race"
    ) {
      continue;
    }

    const start = parseDate(session.date_start);
    if (start === null) {
      continue;
    }

    const distance = Math.abs(start - target);
    if (distance > 2 * DAY_MS) {
      continue;
    }

    if (best === null || distance < best.distance) {
      best = { session, distance };
    }
  }

  return best?.session ?? null;
}

export function createOpenF1ExtrasProvider(
  options: OpenF1ExtrasProviderOptions = {},
): OpenF1ExtrasProvider {
  const client = options.client ?? createOpenF1Client();
  const cache =
    options.cache === undefined ? createMemoryCache() : options.cache;
  const now = options.now ?? Date.now;

  async function loadExtras(
    season: number,
    raceDate: string,
  ): Promise<RaceExtras | null> {
    const sessions = await client.getSessions({
      year: season,
      sessionName: "Race",
    });
    const rawSession = pickRaceSession(sessions, raceDate);
    if (rawSession === null) {
      return null;
    }

    const sessionKey = rawSession.session_key;
    const [
      drivers,
      stints,
      pitStops,
      weather,
      raceControl,
      teamRadio,
      results,
      overtakes,
      laps,
      intervals,
      positions,
    ] = await Promise.all([
      client.getDrivers(sessionKey),
      client.getStints(sessionKey),
      client.getPitStops(sessionKey),
      client.getWeather(sessionKey),
      client.getRaceControl(sessionKey),
      client.getTeamRadio(sessionKey),
      client.getSessionResult(sessionKey),
      client.getOvertakes(sessionKey),
      client.getLaps(sessionKey),
      client.getIntervals(sessionKey),
      client.getPositions(sessionKey),
    ]);

    return {
      session: mapSession(rawSession),
      drivers: drivers
        .map(mapDriver)
        .sort((left, right) => left.driverNumber - right.driverNumber),
      stints: stints
        .map(mapStint)
        .sort(
          (left, right) =>
            left.driverNumber - right.driverNumber ||
            left.stintNumber - right.stintNumber,
        ),
      pitStops: pitStops
        .map(mapPitStop)
        .sort(
          (left, right) =>
            left.driverNumber - right.driverNumber || left.lap - right.lap,
        ),
      weather: weather
        .map(mapWeather)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
      raceControl: raceControl
        .map(mapRaceControl)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
      teamRadio: teamRadio
        .map(mapTeamRadio)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
      results: results.map(mapSessionResult).sort((left, right) => {
        if (left.position === null && right.position === null) {
          return left.driverNumber - right.driverNumber;
        }
        if (left.position === null) {
          return 1;
        }
        if (right.position === null) {
          return -1;
        }
        return left.position - right.position;
      }),
      overtakes: overtakes
        .map(mapOvertake)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
      laps: laps
        .map(mapLap)
        .sort(
          (left, right) =>
            left.driverNumber - right.driverNumber ||
            left.lapNumber - right.lapNumber,
        ),
      intervals: intervals
        .map(mapInterval)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
      positions: positions
        .map(mapPosition)
        .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
    };
  }

  return {
    async getRaceExtras(season, raceDate) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(raceDate)) {
        return null;
      }

      const key = `openf1:race-extras:v1:${season}:${raceDate}`;
      if (cache) {
        const hit = await cache.get(key);
        if (hit.hit) {
          return hit.value as RaceExtras | null;
        }
      }

      const extras = await loadExtras(season, raceDate);
      if (cache && extras !== null) {
        const ttl =
          season < new Date(now()).getFullYear()
            ? COMPLETED_SEASON_TTL_MS
            : CURRENT_SEASON_TTL_MS;
        await cache.set(key, extras, ttl);
      }
      return extras;
    },
  };
}

let defaultProvider: OpenF1ExtrasProvider | null = null;

export function getOpenF1ExtrasProvider(): OpenF1ExtrasProvider {
  defaultProvider ??= createOpenF1ExtrasProvider();
  return defaultProvider;
}
