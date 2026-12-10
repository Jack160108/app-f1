import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { ChampionshipChart } from "@/components/championship-chart";
import { RoundSelector } from "@/components/round-selector";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { StandingsTabs } from "@/components/standings-tabs";
import { getCachedSeasonProgression } from "@/lib/progression-cache";
import { parseRoundValue, parseSeasonValue } from "@/lib/route-params";
import { PROGRESSION_MIN_SEASON } from "@/lib/seasons";
import { getHistoricalProvider } from "@/providers";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export const maxDuration = 60;

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/standings">): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  if (season === null) {
    return { title: t("season.metaInvalid") };
  }

  return { title: t("standings.metaTitle", { season }) };
}

export default async function StandingsPage({
  params,
  searchParams,
}: PageProps<"/seasons/[season]/standings">) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const query = await searchParams;
  const season = parseSeasonValue(seasonParam);

  if (season === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [seasons, schedule] = await Promise.all([
    provider.getSeasons(),
    provider.getSchedule(season),
  ]);
  const requestedRound = parseRoundValue(
    Array.isArray(query.round) ? query.round[0] : (query.round ?? ""),
  );
  const selectedRound =
    requestedRound !== null &&
    schedule.some((race) => race.round === requestedRound)
      ? requestedRound
      : null;
  const [drivers, constructors] = await Promise.all([
    provider.getDriverStandings(season, selectedRound ?? undefined),
    provider.getConstructorStandings(season, selectedRound ?? undefined),
  ]);

  if (drivers.length === 0 && constructors.length === 0) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            Formula 1
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {t("standings.title")}
          </h1>
          <p className="text-muted mt-2 text-sm">
            {selectedRound === null
              ? t("standings.seasonSummary", { season })
              : t("standings.afterRound", { round: selectedRound, season })}
          </p>
        </div>

        <SeasonSelector
          seasons={seasons}
          currentSeason={season}
          target="standings"
        />
      </header>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SeasonNav season={season} />
        {schedule.length > 0 ? (
          <RoundSelector
            season={season}
            rounds={schedule.map((race) => ({
              round: race.round,
              name: race.name,
            }))}
            currentRound={selectedRound}
          />
        ) : null}
      </div>

      <div className="mt-6">
        <StandingsTabs
          drivers={drivers}
          constructors={constructors}
          season={season}
        />
      </div>

      {selectedRound === null && season >= PROGRESSION_MIN_SEASON ? (
        <Suspense fallback={<ProgressionFallback label={t("chart.loading")} />}>
          <SeasonProgression season={season} />
        </Suspense>
      ) : null}
    </div>
  );
}

async function SeasonProgression({ season }: { season: number }) {
  const progression = await getCachedSeasonProgression(season).catch(
    () => null,
  );

  if (progression === null || progression.totalRounds === 0) {
    return null;
  }

  return <ChampionshipChart progression={progression} />;
}

function ProgressionFallback({ label }: { label: string }) {
  return (
    <section aria-busy="true" aria-label={label} className="mt-8">
      <div className="border-line bg-surface h-64 rounded-2xl border motion-safe:animate-pulse" />
    </section>
  );
}
