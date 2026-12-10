import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { FavoritesSection } from "@/components/favorites-section";
import { NextRaceCard } from "@/components/next-race-card";
import { RaceCalendar } from "@/components/race-calendar";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { parseSeasonValue } from "@/lib/route-params";
import { findLatestRace, findNextRace } from "@/lib/schedule";
import { latestSeasonYear } from "@/lib/seasons";
import { getHistoricalProvider } from "@/providers";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]">): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  return {
    title: season === null ? t("season.metaInvalid") : t("season.metaTitle", { season }),
  };
}

export default async function SeasonPage({
  params,
}: PageProps<"/seasons/[season]">) {
  const locale = await getLocale();
  const t = createTranslator(locale);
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

  const now = new Date();
  const isCurrentSeason = latestSeasonYear(seasons) === season;
  const nextRace = isCurrentSeason ? findNextRace(races, now) : null;
  const featuredRace = isCurrentSeason
    ? (nextRace ?? findLatestRace(races))
    : null;

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            Formula 1
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {t("season.title", { season })}
          </h1>
          <p className="text-muted mt-2 text-sm">
            {t("season.raceCountMany", { count: races.length })}
          </p>
        </div>

        <SeasonSelector seasons={seasons} currentSeason={season} />
      </div>

      <div className="mt-6">
        <SeasonNav season={season} />
      </div>

      <div className="mt-6">
        <FavoritesSection season={season} />
      </div>

      {featuredRace !== null ? (
        <div className="mt-6">
          <NextRaceCard
            season={season}
            race={featuredRace.race}
            state={nextRace !== null ? "upcoming" : "completed"}
            startsAt={featuredRace.startsAt}
            now={now}
            locale={locale}
          />
        </div>
      ) : null}

      <div className="mt-6">
        <RaceCalendar season={season} races={races} locale={locale} />
      </div>
    </div>
  );
}
