import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { DriverComparison } from "@/components/driver-comparison";
import { SeasonNav } from "@/components/season-nav";
import { SeasonSelector } from "@/components/season-selector";
import { compareDrivers } from "@/lib/compare";
import { formatDriverName } from "@/lib/format";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import {
  parseCompareDriverIds,
  parseEntityIdList,
  parseSeasonValue,
} from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";

export const instant = false;

interface ComparePageProps {
  params: Promise<{ season: string }>;
  searchParams: Promise<{ drivers?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ season: string }>;
}): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const season = parseSeasonValue(seasonParam);

  return {
    title:
      season === null
        ? t("compare.metaInvalid")
        : t("compare.metaTitle", { season }),
  };
}

export default async function ComparePage({
  params,
  searchParams,
}: ComparePageProps) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam } = await params;
  const { drivers: driversParam } = await searchParams;
  const season = parseSeasonValue(seasonParam);

  if (season === null) {
    notFound();
  }

  await connection();

  const provider = getHistoricalProvider();
  const [seasons, standings] = await Promise.all([
    provider.getSeasons(),
    provider.getDriverStandings(season),
  ]);

  const drivers = [...standings]
    .sort(
      (left, right) =>
        (left.position ?? Number.POSITIVE_INFINITY) -
        (right.position ?? Number.POSITIVE_INFINITY),
    )
    .map((standing) => standing.driver);

  if (drivers.length === 0) {
    return (
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-muted text-sm">{t("compare.noDrivers")}</p>
      </div>
    );
  }

  const requestedIds = parseEntityIdList(driversParam) ?? [];
  const invalidQuery =
    driversParam !== undefined &&
    (requestedIds.length === 0 ||
      (requestedIds.length !== 1 &&
        parseCompareDriverIds(driversParam) === null));
  const left =
    drivers.find((driver) => driver.id === requestedIds[0]) ?? drivers[0];
  const right =
    drivers.find(
      (driver) => driver.id === requestedIds[1] && driver.id !== left.id,
    ) ?? drivers.find((driver) => driver.id !== left.id) ?? null;

  const canCompare = right !== null;
  const [leftResults, leftQualifying, rightResults, rightQualifying] =
    canCompare
      ? await Promise.all([
          provider.getDriverSeasonResults(left.id, season),
          provider.getDriverSeasonQualifying(left.id, season),
          provider.getDriverSeasonResults(right.id, season),
          provider.getDriverSeasonQualifying(right.id, season),
        ])
      : [[], [], [], []];

  const comparison = canCompare
    ? compareDrivers(
        { driver: left, results: leftResults, qualifying: leftQualifying },
        { driver: right, results: rightResults, qualifying: rightQualifying },
      )
    : null;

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
        <span>{t("compare.title")}</span>
      </nav>

      <header className="border-line bg-surface mt-5 overflow-hidden rounded-3xl border shadow-sm">
        <div className="relative px-5 py-6 sm:px-7 sm:py-8">
          <span
            aria-hidden="true"
            className="bg-accent absolute inset-y-0 left-0 w-1"
          />
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            {t("compare.eyebrow")} · {t("common.season")} {season}
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
            {t("compare.title")}
          </h1>
          <p className="text-muted mt-2 max-w-2xl text-sm">
            {t("compare.description")}
          </p>
        </div>
      </header>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SeasonNav season={season} />
        <SeasonSelector
          seasons={seasons}
          currentSeason={season}
          target="compare"
          entityId={right === null ? left.id : `${left.id},${right.id}`}
        />
      </div>

      <form
        method="get"
        action={`/seasons/${season}/compare`}
        className="border-line bg-surface mt-6 rounded-2xl border p-4 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="compare-left"
              className="text-muted text-xs font-semibold tracking-[0.14em] uppercase"
            >
              {t("compare.driverA")}
            </label>
            <select
              id="compare-left"
              name="drivers"
              defaultValue={left.id}
              className="border-line bg-surface text-ink hover:border-line-strong focus-visible:border-accent focus-visible:outline-accent mt-1.5 w-full rounded-lg border px-3 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {formatDriverName(driver)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-right"
              className="text-muted text-xs font-semibold tracking-[0.14em] uppercase"
            >
              {t("compare.driverB")}
            </label>
            <select
              id="compare-right"
              name="drivers"
              defaultValue={right?.id ?? ""}
              className="border-line bg-surface text-ink hover:border-line-strong focus-visible:border-accent focus-visible:outline-accent mt-1.5 w-full rounded-lg border px-3 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {right === null ? <option value="">—</option> : null}
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {formatDriverName(driver)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="bg-ink text-canvas hover:bg-accent focus-visible:outline-accent rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("compare.submit")}
          </button>
        </div>

        {invalidQuery ? (
          <p className="text-muted mt-3 text-sm" role="status">
            {t("compare.invalidQuery")}
          </p>
        ) : null}
      </form>

      {comparison === null ? (
        <p className="text-muted mt-8 text-sm">{t("compare.noDrivers")}</p>
      ) : (
        <DriverComparison
          season={season}
          comparison={comparison}
          locale={locale}
        />
      )}
    </div>
  );
}
