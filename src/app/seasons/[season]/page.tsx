import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { RaceCalendar } from "@/components/race-calendar";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]">): Promise<Metadata> {
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  return {
    title: season === null ? "Stagione non valida" : `Stagione ${season}`,
  };
}

export default async function SeasonPage({
  params,
}: PageProps<"/seasons/[season]">) {
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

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
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            Formula 1
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            Stagione {season}
          </h1>
          <p className="text-muted mt-2 text-sm">
            {races.length} {races.length === 1 ? "gara" : "gare"} in calendario
          </p>
        </div>

        <SeasonSelector seasons={seasons} currentSeason={season} />
      </div>

      <div className="mt-6">
        <SeasonNav season={season} />
      </div>

      <div className="mt-6">
        <RaceCalendar season={season} races={races} />
      </div>
    </div>
  );
}
