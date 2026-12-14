import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { DriverCareerSection } from "@/components/driver-career";
import { DriverFavoriteButton } from "@/components/driver-favorite-button";
import { DriverSeasonTable } from "@/components/driver-season-table";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatTile } from "@/components/ui/stat-tile";
import { getCachedDriverCareer } from "@/lib/career-cache";
import {
  formatBirthDate,
  formatDriverName,
  formatNationality,
  formatPoints,
} from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { parseEntityId, parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export const maxDuration = 60;

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/drivers/[driverId]">): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  return {
    title:
      season === null
        ? t("driver.metaInvalid")
        : t("driver.metaTitle", { season }),
  };
}

export default async function DriverPage({
  params,
}: PageProps<"/seasons/[season]/drivers/[driverId]">) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam, driverId: driverIdParam } = await params;
  const season = parseSeasonValue(seasonParam);
  const driverId = parseEntityId(driverIdParam);

  if (season === null || driverId === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [seasons, entries, career] = await Promise.all([
    provider.getSeasons(),
    provider.getDriverSeasonResults(driverId, season),
    getCachedDriverCareer(driverId),
  ]);

  if (entries.length === 0) {
    notFound();
  }

  const driver = entries[0].result.driver;
  const constructor = entries[0].result.constructor;
  const totalPoints = entries.reduce(
    (sum, entry) => sum + entry.result.points,
    0,
  );
  const wins = entries.filter((entry) => entry.result.position === 1).length;
  const podiums = entries.filter(
    (entry) => entry.result.position !== null && entry.result.position <= 3,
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
        <span>{formatDriverName(driver)}</span>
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
                {t("driver.eyebrow")} · {t("common.season")} {season}
              </p>
              <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
                {formatDriverName(driver)}
              </h1>
              <p className="text-muted mt-2 text-sm">
                {formatNationality(driver.nationality, locale) ?? "—"} ·{" "}
                {constructor.name}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {driver.number !== null && driver.number !== undefined ? (
                <span className="border-line bg-surface-muted text-muted rounded-full border px-3 py-1.5 text-xs font-semibold">
                  #{driver.number}
                </span>
              ) : null}
              {driver.code !== null && driver.code !== undefined ? (
                <span className="border-line bg-surface-muted text-muted rounded-full border px-3 py-1.5 text-xs font-semibold">
                  {driver.code}
                </span>
              ) : null}
              <DriverFavoriteButton
                driver={driver}
                season={season}
                constructorName={constructor.name}
              />
              <Link
                href={`/seasons/${season}/compare?drivers=${encodeURIComponent(driverId)}`}
                className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t("compare.driverLink")}
              </Link>
              {driver.url !== null && driver.url !== undefined ? (
                <a
                  href={driver.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t("common.wikipedia")}
                </a>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label={t("driver.statRaces")}
              value={entries.length}
              detail={t("driver.statRacesDetail")}
            />
            <StatTile
              label={t("driver.statWins")}
              value={wins}
              detail={t("driver.statWinsDetail")}
            />
            <StatTile
              label={t("driver.statPodiums")}
              value={podiums}
              detail={t("driver.statPodiumsDetail")}
            />
            <StatTile
              label={t("driver.statPoints")}
              value={formatPoints(totalPoints, locale)}
              detail={t("season.title", { season })}
            />
          </dl>

          {driver.dateOfBirth !== null && driver.dateOfBirth !== undefined ? (
            <p className="text-subtle mt-3 text-xs">
              {t("driver.born")} {formatBirthDate(driver.dateOfBirth, locale)}
            </p>
          ) : null}
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SeasonNav season={season} />
        <SeasonSelector
          seasons={seasons}
          currentSeason={season}
          target="driver"
          entityId={driverId}
        />
      </div>

      {career !== null ? (
        <div className="mt-8">
          <DriverCareerSection career={career} locale={locale} />
        </div>
      ) : null}

      <section aria-labelledby="driver-results-title" className="mt-8">
        <SectionHeading
          id="driver-results-title"
          eyebrow={t("driver.resultsEyebrow")}
          title={t("driver.resultsTitle")}
          action={
            <span className="border-line bg-surface-muted text-muted rounded-full border px-2.5 py-1 text-[11px] font-semibold">
              {t("driver.resultsCount", { count: entries.length })}
            </span>
          }
        />
        <div className="mt-4">
          <DriverSeasonTable
            season={season}
            entries={entries}
            locale={locale}
          />
        </div>
      </section>
    </div>
  );
}
