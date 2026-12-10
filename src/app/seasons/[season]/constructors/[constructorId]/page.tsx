import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ConstructorFavoriteButton } from "@/components/constructor-favorite-button";
import { ConstructorSeasonTable } from "@/components/constructor-season-table";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatTile } from "@/components/ui/stat-tile";
import { formatNationality, formatPoints } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { parseEntityId, parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/constructors/[constructorId]">): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  return {
    title:
      season === null
        ? t("constructor.metaInvalid")
        : t("constructor.metaTitle", { season }),
  };
}

export default async function ConstructorPage({
  params,
}: PageProps<"/seasons/[season]/constructors/[constructorId]">) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam, constructorId: constructorIdParam } = await params;
  const season = parseSeasonValue(seasonParam);
  const constructorId = parseEntityId(constructorIdParam);

  if (season === null || constructorId === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [seasons, entries] = await Promise.all([
    provider.getSeasons(),
    provider.getConstructorSeasonResults(constructorId, season),
  ]);

  if (entries.length === 0) {
    notFound();
  }

  const constructor = entries[0].results[0].constructor;
  const totalPoints = entries.reduce(
    (sum, entry) =>
      sum + entry.results.reduce((raceSum, result) => raceSum + result.points, 0),
    0,
  );
  const wins = entries.filter((entry) =>
    entry.results.some((result) => result.position === 1),
  ).length;
  const podiums = entries.filter((entry) =>
    entry.results.some(
      (result) => result.position !== null && result.position <= 3,
    ),
  ).length;

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav
        aria-label={t("nav.breadcrumb")}
        className="text-muted flex flex-wrap items-center gap-2 text-sm"
      >
        <Link
          href={`/seasons/${season}`}
          className="text-muted hover:text-accent focus-visible:outline-accent rounded-md font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.season")} {season}
        </Link>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <Link
          href={`/seasons/${season}/standings`}
          className="text-muted hover:text-accent focus-visible:outline-accent rounded-md font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.standings")}
        </Link>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <span>{constructor.name}</span>
      </nav>

      <header className="border-line bg-surface mt-5 overflow-hidden rounded-3xl border shadow-sm">
        <div className="relative px-5 py-6 sm:px-7 sm:py-8">
          <span
            aria-hidden="true"
            className="bg-accent absolute inset-y-0 left-0 w-1"
          />
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
                {t("constructor.eyebrow")} · {t("common.season")} {season}
              </p>
              <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
                {constructor.name}
              </h1>
              <p className="text-muted mt-2 text-sm">
                {formatNationality(constructor.nationality, locale) ?? "—"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <ConstructorFavoriteButton
                constructor={constructor}
                season={season}
              />
              {constructor.url !== null && constructor.url !== undefined ? (
                <a
                  href={constructor.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t("common.wikipedia")}
                </a>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label={t("constructor.statRaces")}
              value={entries.length}
              detail={t("constructor.statRacesDetail")}
            />
            <StatTile
              label={t("constructor.statWins")}
              value={wins}
              detail={t("constructor.statWinsDetail")}
            />
            <StatTile
              label={t("constructor.statPodiums")}
              value={podiums}
              detail={t("constructor.statPodiumsDetail")}
            />
            <StatTile
              label={t("constructor.statPoints")}
              value={formatPoints(totalPoints, locale)}
              detail={t("season.title", { season })}
            />
          </dl>
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SeasonNav season={season} />
        <SeasonSelector
          seasons={seasons}
          currentSeason={season}
          target="constructor"
          entityId={constructorId}
        />
      </div>

      <section aria-labelledby="constructor-results-title" className="mt-8">
        <SectionHeading
          id="constructor-results-title"
          eyebrow={t("constructor.resultsEyebrow")}
          title={t("constructor.resultsTitle")}
          action={
            <span className="border-line bg-surface-muted text-muted rounded-full border px-2.5 py-1 text-[11px] font-semibold">
              {t("constructor.resultsCount", { count: entries.length })}
            </span>
          }
        />
        <div className="mt-4">
          <ConstructorSeasonTable
            season={season}
            entries={entries}
            locale={locale}
          />
        </div>
      </section>
    </div>
  );
}
