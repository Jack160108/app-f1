import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { CircuitTrackMap } from "@/components/circuit-track-map";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatTile } from "@/components/ui/stat-tile";
import {
  formatCircuitLocation,
  formatRaceDate,
  formatRaceTime,
} from "@/lib/format";
import { getCachedCircuitHistory } from "@/lib/circuit-history-cache";
import { getCircuitMap } from "@/lib/circuit-map";
import { parseEntityId } from "@/lib/route-params";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export const instant = false;

interface CircuitPageProps {
  params: Promise<{ circuitId: string }>;
}

export async function generateMetadata({
  params,
}: CircuitPageProps): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { circuitId } = await params;
  const id = parseEntityId(circuitId);

  if (id === null) {
    return { title: t("circuit.metaInvalid") };
  }

  const history = await getCachedCircuitHistory(id);

  if (history === null) {
    return { title: t("circuit.metaInvalid") };
  }

  return {
    title: t("circuit.metaTitle", { circuit: history.circuit.name }),
    description: t("circuit.metaDescription", {
      circuit: history.circuit.name,
    }),
  };
}

function formatLength(meters: number | null): string {
  if (meters === null || meters === undefined) {
    return "—";
  }
  return `${(meters / 1000).toFixed(3)} km`;
}

function formatNumber(value: number | null): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return String(value);
}

function RecordCard({
  title,
  entries,
}: {
  title: string;
  entries: Array<{ label: string; count: number }>;
}) {
  if (entries.length === 0) {
    return null;
  }
  return (
    <section
      aria-labelledby={`record-${title.toLowerCase().replace(/\s+/g, "-")}`}
      className="border-line bg-surface-muted/60 rounded-xl border p-3"
    >
      <h3
        id={`record-${title.toLowerCase().replace(/\s+/g, "-")}`}
        className="text-accent text-[11px] font-semibold tracking-[0.14em] uppercase"
      >
        {title}
      </h3>
      <ol className="mt-2 space-y-1.5">
        {entries.map((entry, index) => (
          <li
            key={entry.label}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="text-ink truncate">
              {index + 1}. {entry.label}
            </span>
            <span className="text-muted shrink-0">×{entry.count}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function CircuitPage({ params }: CircuitPageProps) {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { circuitId } = await params;
  const id = parseEntityId(circuitId);

  if (id === null) {
    notFound();
  }

  await connection();

  const history = await getCachedCircuitHistory(id);

  if (history === null) {
    notFound();
  }

  const map = getCircuitMap(history.circuit.locality ?? history.circuit.name);

  const lastSeason = history.lastSeason ?? new Date().getUTCFullYear();

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav
        aria-label={t("nav.breadcrumb")}
        className="text-muted flex flex-wrap items-center gap-2 text-sm"
      >
        <Link
          href="/"
          className="text-muted hover:text-accent focus-visible:outline-accent rounded-md font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.calendar")}
        </Link>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <Link
          href={`/seasons/${lastSeason}`}
          className="text-muted hover:text-accent focus-visible:outline-accent rounded-md font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.season")} {lastSeason}
        </Link>
        <span aria-hidden="true" className="text-line-strong">
          /
        </span>
        <span>{history.circuit.name}</span>
      </nav>

      <header className="border-line bg-surface mt-5 overflow-hidden rounded-3xl border shadow-sm">
        <div className="relative px-5 py-6 sm:px-7 sm:py-8">
          <span
            aria-hidden="true"
            className="bg-accent absolute inset-y-0 left-0 w-1"
          />
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            {t("circuit.eyebrow")}
          </p>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
            {history.circuit.name}
          </h1>
          <p className="text-muted mt-2 max-w-2xl text-sm">
            {formatCircuitLocation(history.circuit, locale)}
          </p>
        </div>

        <dl className="mx-5 mt-6 grid grid-cols-2 gap-2 px-5 pb-6 sm:grid-cols-4">
          <StatTile
            label={t("circuit.lengthLabel")}
            value={formatLength(map?.lengthMeters ?? null)}
            detail={t("circuit.lengthDetail")}
          />
          <StatTile
            label={t("circuit.firstSeasonLabel")}
            value={formatNumber(history.firstSeason)}
            detail={t("circuit.firstSeasonDetail")}
          />
          <StatTile
            label={t("circuit.lastSeasonLabel")}
            value={formatNumber(history.lastSeason)}
            detail={t("circuit.lastSeasonDetail")}
          />
          <StatTile
            label={t("circuit.totalEditionsLabel")}
            value={history.totalEditions}
            detail={t("circuit.totalEditionsDetail")}
          />
        </dl>
      </header>

      <CircuitTrackMap
        name={history.circuit.name}
        map={map}
        ariaLabel={t("circuit.mapAria", { circuit: history.circuit.name })}
        caption={t("circuit.mapCaption", { circuit: history.circuit.name })}
        unavailableTitle={t("circuit.mapUnavailableTitle")}
        unavailableDescription={t("circuit.mapUnavailableDescription")}
      />

      <section aria-labelledby="circuit-records-title" className="mt-8">
        <SectionHeading
          id="circuit-records-title"
          eyebrow={t("circuit.recordsEyebrow")}
          title={t("circuit.recordsTitle")}
          description={t("circuit.recordsDescription")}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {history.wins.drivers.length > 0 ? (
            <RecordCard
              title={t("circuit.winsDrivers")}
              entries={history.wins.drivers.map((record) => ({
                label: `${record.driver.firstName} ${record.driver.lastName}`,
                count: record.count,
              }))}
            />
          ) : null}
          {history.wins.constructors.length > 0 ? (
            <RecordCard
              title={t("circuit.winsConstructors")}
              entries={history.wins.constructors.map((record) => ({
                label: record.constructor.name,
                count: record.count,
              }))}
            />
          ) : null}
          {history.poles.drivers.length > 0 ? (
            <RecordCard
              title={t("circuit.polesDrivers")}
              entries={history.poles.drivers.map((record) => ({
                label: `${record.driver.firstName} ${record.driver.lastName}`,
                count: record.count,
              }))}
            />
          ) : null}
          {history.poles.constructors.length > 0 ? (
            <RecordCard
              title={t("circuit.polesConstructors")}
              entries={history.poles.constructors.map((record) => ({
                label: record.constructor.name,
                count: record.count,
              }))}
            />
          ) : null}
        </div>
      </section>

      <section aria-labelledby="circuit-recent-title" className="mt-8">
        <SectionHeading
          id="circuit-recent-title"
          eyebrow={t("circuit.recentEyebrow")}
          title={t("circuit.recentTitle")}
          description={t("circuit.recentDescription", {
            count: history.editions.length,
          })}
        />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[52rem]" role="table">
            <caption className="sr-only">
              {t("circuit.recentCaption", { circuit: history.circuit.name })}
            </caption>
            <thead>
              <tr className="border-line border-b">
                <th
                  scope="col"
                  className="text-subtle px-3 py-2 text-left text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  {t("common.season")}
                </th>
                <th
                  scope="col"
                  className="text-subtle px-3 py-2 text-left text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  {t("common.race")}
                </th>
                <th
                  scope="col"
                  className="text-subtle px-3 py-2 text-left text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  {t("circuit.colWinner")}
                </th>
                <th
                  scope="col"
                  className="text-subtle px-3 py-2 text-left text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  {t("circuit.colPole")}
                </th>
                <th
                  scope="col"
                  className="text-subtle px-3 py-2 text-left text-xs font-semibold tracking-[0.14em] uppercase"
                >
                  {t("circuit.colFastestLap")}
                </th>
              </tr>
            </thead>
            <tbody>
              {history.editions.map((edition) => (
                <tr
                  key={`${edition.race.season}-${edition.race.round}`}
                  className="border-line border-b last:border-b-0"
                >
                  <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                    {edition.race.season}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/seasons/${edition.race.season}/races/${edition.race.round}`}
                      className="text-ink hover:text-accent focus-visible:outline-accent block focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <p className="font-semibold">{edition.race.name}</p>
                      <p className="text-muted text-xs">
                        {formatRaceDate(edition.race.date, locale)}
                        {formatRaceTime(
                          edition.race.date,
                          edition.race.time,
                          locale,
                        ) !== null
                          ? ` · ${formatRaceTime(edition.race.date, edition.race.time, locale)}`
                          : ""}
                      </p>
                    </Link>
                  </td>
                  <td className="px-3 py-2">
                    {edition.winner ? (
                      <>
                        <p className="text-ink font-semibold">
                          {edition.winner.driver.firstName}{" "}
                          {edition.winner.driver.lastName}
                        </p>
                        <p className="text-muted text-xs">
                          {edition.winner.constructor.name}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted">
                        {t("circuit.notAvailable")}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {edition.pole ? (
                      <>
                        <p className="text-ink font-semibold">
                          {edition.pole.driver.firstName}{" "}
                          {edition.pole.driver.lastName}
                        </p>
                        <p className="text-muted text-xs">
                          {edition.pole.constructor.name}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted">
                        {t("circuit.notAvailable")}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {edition.fastestLap ? (
                      <>
                        <p className="text-ink font-semibold">
                          {edition.fastestLap.driver.firstName}{" "}
                          {edition.fastestLap.driver.lastName}
                        </p>
                        <p className="text-muted text-xs">
                          {edition.fastestLap.fastestLap?.time?.time ??
                            t("circuit.notAvailable")}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted">
                        {t("circuit.notAvailable")}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
