import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { StandingsTabs } from "@/components/standings-tabs";
import { parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/standings">): Promise<Metadata> {
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  if (season === null) {
    return { title: "Stagione non valida" };
  }

  return { title: `Classifica • Stagione ${season}` };
}

export default async function StandingsPage({
  params,
}: PageProps<"/seasons/[season]/standings">) {
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  if (season === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [drivers, constructors] = await Promise.all([
    provider.getDriverStandings(season),
    provider.getConstructorStandings(season),
  ]);

  if (drivers.length === 0 && constructors.length === 0) {
    notFound();
  }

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
        <span>Classifica</span>
      </nav>

      <header className="mt-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
          {season}
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
          Classifica piloti e costruttori
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Risultati della stagione {season}
        </p>
      </header>

      <div className="mt-8">
        <StandingsTabs
          drivers={drivers}
          constructors={constructors}
        />
      </div>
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