import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { RaceExtras } from "@/components/race-extras";
import { RaceTabs } from "@/components/race-tabs";
import { RaceTiming } from "@/components/race-timing";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatTile } from "@/components/ui/stat-tile";
import {
  formatCircuitLocation,
  formatRaceDate,
  formatRaceTime,
  formatSessionKind,
  formatSessionName,
} from "@/lib/format";
import { parseRoundValue, parseSeasonValue } from "@/lib/route-params";
import { getHistoricalProvider } from "@/providers";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function generateMetadata({
  params,
}: PageProps<"/seasons/[season]/races/[round]">): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);
  const { season: seasonParam, round: roundParam } = await params;
  const season = parseSeasonValue(seasonParam);
  const round = parseRoundValue(roundParam);

  if (season === null || round === null) {
    return { title: t("race.metaInvalid") };
  }

  return { title: t("race.metaTitle", { round, season }) };
}

export default async function RacePage({
  params,
}: PageProps<"/seasons/[season]/races/[round]">) {
  const locale = await getLocale();
  const t = createTranslator(locale);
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

  const raceTime = formatRaceTime(race.date, race.time, locale);
  const sessions = [...(race.sessions ?? [])].sort((left, right) =>
    `${left.date}T${left.time ?? "00:00:00Z"}`.localeCompare(
      `${right.date}T${right.time ?? "00:00:00Z"}`,
    ),
  );
  const totalLaps = results.reduce(
    (maximum, result) => Math.max(maximum, result.laps ?? 0),
    0,
  );
  const coordinates =
    race.circuit.latitude !== undefined &&
    race.circuit.latitude !== null &&
    race.circuit.longitude !== undefined &&
    race.circuit.longitude !== null
      ? `${race.circuit.latitude}, ${race.circuit.longitude}`
      : null;

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <nav
        aria-label={t("nav.breadcrumb")}
        className="text-muted flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/seasons/${season}`}
            className="text-muted hover:text-accent focus-visible:outline-accent inline-flex items-center gap-1 rounded-md font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <ChevronLeftIcon />
            {t("common.season")} {season}
          </Link>
          <span aria-hidden="true" className="text-line-strong">
            /
          </span>
          <span>{t("race.round", { round: race.round })}</span>
        </div>
        <Link
          href={`/seasons/${season}/standings`}
          className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.standings")}
        </Link>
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
                {t("race.eyebrow", { round: race.round, season })}
              </p>
              <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-5xl">
                {race.name}
              </h1>
              <p className="text-muted mt-2 max-w-2xl text-sm">
                {race.circuit.name} ·{" "}
                {formatCircuitLocation(race.circuit, locale)}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {race.url !== null && race.url !== undefined ? (
                <a
                  href={race.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t("race.racePage")}
                  <ExternalLinkIcon />
                </a>
              ) : null}
              <Link
                href={`/circuits/${race.circuit.id}`}
                className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t("race.circuitDetails")}
              </Link>
              {race.circuit.url !== null && race.circuit.url !== undefined ? (
                <a
                  href={race.circuit.url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {t("race.circuitPage")}
                  <ExternalLinkIcon />
                </a>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label={t("race.timeLabel")}
              value={raceTime ?? "—"}
              detail={t("race.timeDetail")}
            />
            <StatTile
              label={t("race.lapsLabel")}
              value={totalLaps > 0 ? totalLaps : "—"}
              detail={t("race.lapsDetail")}
            />
            <StatTile
              label={t("race.circuitLabel")}
              value={race.circuit.name}
              valueClassName="text-base"
              detail={
                coordinates ?? formatCircuitLocation(race.circuit, locale)
              }
              className="max-[359px]:col-span-2"
            />
            <StatTile
              label={t("common.date")}
              value={formatRaceDate(race.date, locale)}
              detail={t("season.title", { season })}
              className="max-[359px]:col-span-2"
            />
          </dl>
        </div>
      </header>

      <nav
        aria-label={t("race.scheduleNav")}
        className="border-line bg-surface mt-6 flex gap-1 overflow-x-auto rounded-full border p-1 shadow-sm"
      >
        <a
          href="#programma"
          className="text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("race.scheduleNav")}
        </a>
        <a
          href="#risultati"
          className="text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("race.resultsNav")}
        </a>
        <a
          href="#tempi"
          className="text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="sm:hidden">{t("race.timesShort")}</span>
          <span className="hidden sm:inline">{t("race.timesLong")}</span>
        </a>
        <a
          href="#dati"
          className="text-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span className="sm:hidden">{t("race.dataShort")}</span>
          <span className="hidden sm:inline">{t("race.dataLong")}</span>
        </a>
      </nav>

      {sessions.length > 0 ? (
        <section
          id="programma"
          aria-labelledby="weekend-schedule-title"
          className="border-line bg-surface mt-6 scroll-mt-24 rounded-2xl border p-5 shadow-sm"
        >
          <SectionHeading
            id="weekend-schedule-title"
            eyebrow={t("race.weekendEyebrow")}
            title={t("race.scheduleTitle")}
            action={
              <span className="border-line bg-surface-muted text-muted rounded-full border px-2.5 py-1 text-[11px] font-semibold">
                {t("race.sessionCount", { count: sessions.length })}
              </span>
            }
          />
          <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => (
              <li
                key={`${session.kind}-${session.date}-${session.name}`}
                className="border-line bg-surface-muted/50 rounded-xl border px-3 py-2.5"
              >
                <p className="text-accent text-[10px] font-semibold tracking-[0.14em] uppercase">
                  {formatSessionKind(session.kind, locale)}
                </p>
                <p className="text-ink mt-0.5 text-sm font-semibold">
                  {formatSessionName(session.name, locale)}
                </p>
                <p className="text-muted mt-1 text-xs tabular-nums">
                  {formatRaceDate(session.date, locale)}
                  {formatRaceTime(session.date, session.time, locale) !== null
                    ? ` · ${formatRaceTime(session.date, session.time, locale)}`
                    : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <div id="risultati" className="mt-8 scroll-mt-24">
        <RaceTabs results={results} qualifying={qualifying} sprint={sprint} />
      </div>

      <RaceTiming
        key={`${season}-${round}-timing`}
        season={season}
        round={round}
        results={results}
      />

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

function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3.5"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}
