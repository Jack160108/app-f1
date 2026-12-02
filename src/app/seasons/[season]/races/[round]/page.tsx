import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { RaceExtras } from "@/components/race-extras";
import { RaceTabs } from "@/components/race-tabs";
import { formatCircuitLocation, formatRaceDate } from "@/lib/format";
import { parseRoundValue, parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/races/[round]">): Promise<Metadata> {
  const { season: seasonParam, round: roundParam } = await params;
  const season = parseSeasonValue(seasonParam);
  const round = parseRoundValue(roundParam);

  if (season === null || round === null) {
    return { title: "Gara non valida" };
  }

  return { title: `Gara ${round} · Stagione ${season}` };
}

export default async function RacePage({
  params,
}: PageProps<"/seasons/[season]/races/[round]">) {
  const { season: seasonParam, round: roundParam } = await params;
  const season = parseSeasonValue(seasonParam);
  const round = parseRoundValue(roundParam);

  if (season === null || round === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const schedule = await provider.getSchedule(season);
  const race = schedule.find((candidate) => candidate.round === round);

  if (race === undefined) {
    notFound();
  }

  const [results, qualifying, sprint] = await Promise.all([
    provider.getRaceResults(season, round),
    provider.getQualifyingResults(season, round),
    provider.getSprintResults(season, round),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav
        aria-label="Percorso"
        className="flex flex-wrap items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400"
      >
        <Link
          href={`/seasons/${season}`}
          className="inline-flex items-center gap-1 rounded-md font-medium text-zinc-600 transition hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-zinc-300 dark:hover:text-red-400"
        >
          <ChevronLeftIcon />
          Stagione {season}
        </Link>
        <span aria-hidden="true">/</span>
        <span>Round {race.round}</span>
      </nav>

      <header className="mt-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
          {formatRaceDate(race.date)}
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
          {race.name}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {race.circuit.name} · {formatCircuitLocation(race.circuit)}
        </p>
      </header>

      <div className="mt-8">
        <RaceTabs results={results} qualifying={qualifying} sprint={sprint} />
      </div>

      <RaceExtras key={`${season}-${round}`} season={season} round={round} />
    </div>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}