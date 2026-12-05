import { connection } from "next/server";

import { raceSchema, type Race } from "@/domain";
import { getHistoricalProvider, getLiveProvider } from "@/providers";

interface RaceReferences {
  lastRace: Race | null;
  nextRace: Race | null;
}

function raceDeadline(race: Race): string {
  return `${race.date}T${race.time ?? "23:59:59Z"}`;
}

function pickReferences(schedule: readonly Race[], now: Date): RaceReferences {
  const timestamp = now.getTime();
  let lastRace: Race | null = null;
  let nextRace: Race | null = null;

  for (const race of schedule) {
    const deadline = new Date(raceDeadline(race)).getTime();
    if (Number.isNaN(deadline)) {
      continue;
    }
    if (deadline <= timestamp) {
      if (
        lastRace === null ||
        deadline > new Date(raceDeadline(lastRace)).getTime()
      ) {
        lastRace = race;
      }
    } else if (
      nextRace === null ||
      deadline < new Date(raceDeadline(nextRace)).getTime()
    ) {
      nextRace = race;
    }
  }

  return { lastRace, nextRace };
}

async function loadRaceReferences(now: Date): Promise<RaceReferences> {
  const provider = getHistoricalProvider();
  const year = now.getUTCFullYear();
  let references: RaceReferences = { lastRace: null, nextRace: null };

  try {
    const schedule = await provider.getSchedule(year);
    references = pickReferences(schedule, now);
  } catch {
    return references;
  }

  if (references.lastRace === null) {
    try {
      const previous = await provider.getSchedule(year - 1);
      references.lastRace =
        [...previous]
          .sort((left, right) => left.date.localeCompare(right.date))
          .at(-1) ?? null;
    } catch {
      references.lastRace = null;
    }
  }

  if (references.nextRace === null) {
    try {
      const upcoming = await provider.getSchedule(year + 1);
      references.nextRace =
        [...upcoming]
          .sort((left, right) => left.date.localeCompare(right.date))
          .at(0) ?? null;
    } catch {
      references.nextRace = null;
    }
  }

  return references;
}

export const GET = async (): Promise<Response> => {
  await connection();

  const provider = getLiveProvider();

  let session = null;
  try {
    session = await provider.getCurrentSession();
  } catch {
    session = null;
  }

  const isLive = session?.isLive ?? false;
  let references: RaceReferences = { lastRace: null, nextRace: null };
  if (!isLive) {
    references = await loadRaceReferences(new Date());
  }

  return new Response(
    JSON.stringify({
      session,
      isLive,
      lastRace: references.lastRace
        ? raceSchema.parse(references.lastRace)
        : null,
      nextRace: references.nextRace
        ? raceSchema.parse(references.nextRace)
        : null,
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store, max-age=0",
      },
    },
  );
};
