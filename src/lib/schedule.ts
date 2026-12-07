import type { Race } from "@/domain";

export interface ScheduledRace {
  race: Race;
  startsAt: Date;
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const TIMEZONE_PATTERN = /([zZ]|[+-]\d{2}:?\d{2})$/;

function normalizeInstant(date: string, time: string | null | undefined): Date {
  const clock =
    time === null || time === undefined || time === "" ? "00:00:00" : time;
  const withZone = TIMEZONE_PATTERN.test(clock) ? clock : `${clock}Z`;
  return new Date(`${date}T${withZone}`);
}

export function raceStartInstant(race: Race): Date | null {
  const instant = normalizeInstant(race.date, race.time);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

export function findNextRace(
  races: readonly Race[],
  now: Date,
): ScheduledRace | null {
  let next: ScheduledRace | null = null;
  for (const race of races) {
    const startsAt = raceStartInstant(race);
    if (startsAt === null || startsAt.getTime() <= now.getTime()) {
      continue;
    }
    if (next === null || startsAt.getTime() < next.startsAt.getTime()) {
      next = { race, startsAt };
    }
  }
  return next;
}

export function findLatestRace(races: readonly Race[]): ScheduledRace | null {
  let latest: ScheduledRace | null = null;
  for (const race of races) {
    const startsAt = raceStartInstant(race);
    if (startsAt === null) {
      continue;
    }
    if (latest === null || startsAt.getTime() > latest.startsAt.getTime()) {
      latest = { race, startsAt };
    }
  }
  return latest;
}

export function splitCountdown(remainingMs: number): CountdownParts {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
  };
}
