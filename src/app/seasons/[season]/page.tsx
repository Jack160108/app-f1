import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { RaceCalendar } from "@/components/race-calendar";
import { SeasonSelector } from "@/components/season-selector";
import { getHistoricalProvider } from "@/providers";

const SEASON_PATTERN = /^\d{4}$/;
const FIRST_SEASON = 1950;

function parseSeason(value: string): number | null {
  if (!SEASON_PATTERN.test(value)) {
    return null;
  }

  const season = Number(value);
  return season >= FIRST_SEASON ? season : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]">): Promise<Metadata> {
  const { season: seasonParam } = await params;
  const season = parseSeason(seasonParam);

  return {
    title: season === null ? "Stagione non valida" : `Stagione ${season}`,
  };
}

export default async function SeasonPage({
  params,
}: PageProps<"/seasons/[season]">) {
  const { season: seasonParam } = await params;
  const season = parseSeason(seasonParam);

  if (season === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [seasons, races] = await Promise.all([
    provider.getSeasons(),
    provider.getSchedule(season),
  ]);

  if (races.length === 0) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
            Calendario
          </p>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
            Stagione {season}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {races.length} {races.length === 1 ? "gara" : "gare"} in calendario
          </p>
        </div>

        <SeasonSelector seasons={seasons} currentSeason={season} />
      </div>

      <div className="mt-8">
        <RaceCalendar season={season} races={races} />
      </div>
    </div>
  );
}
