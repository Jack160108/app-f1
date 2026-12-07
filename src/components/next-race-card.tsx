import Link from "next/link";

import type { Race } from "@/domain";
import {
  formatCircuitLocation,
  formatRaceDate,
  formatRaceTime,
} from "@/lib/format";
import { createTranslator, DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

import { NextRaceCountdown } from "./next-race-countdown";

export interface NextRaceCardProps {
  season: number;
  race: Race;
  state: "upcoming" | "completed";
  startsAt: Date;
  now: Date;
  locale?: Locale;
}

export function NextRaceCard({
  season,
  race,
  state,
  startsAt,
  now,
  locale = DEFAULT_LOCALE,
}: NextRaceCardProps) {
  const t = createTranslator(locale);
  const raceTime = formatRaceTime(race.date, race.time, locale);
  const location = formatCircuitLocation(race.circuit, locale);
  const hasSprint =
    race.sessions?.some((session) => session.kind === "sprint") ?? false;
  const isUpcoming = state === "upcoming";

  return (
    <section
      aria-labelledby="next-race-title"
      className="border-line bg-surface relative overflow-hidden rounded-3xl border shadow-sm"
    >
      <span
        aria-hidden="true"
        className="bg-accent absolute inset-y-0 left-0 w-1"
      />
      <div className="flex flex-col gap-6 px-5 py-6 sm:px-7 sm:py-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
              {t(
                isUpcoming
                  ? "nextRace.eyebrowUpcoming"
                  : "nextRace.eyebrowCompleted",
              )}
            </p>
            {hasSprint ? (
              <span className="bg-accent-soft text-accent rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase">
                {t("nextRace.sprintBadge")}
              </span>
            ) : null}
          </div>
          <h2
            id="next-race-title"
            className="font-display text-ink mt-1 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {race.name}
          </h2>
          <p className="text-muted mt-1 text-sm">
            {t("race.round", { round: race.round })} · {race.circuit.name}
          </p>
          <div className="text-subtle mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <time dateTime={race.date}>
              {formatRaceDate(race.date, locale)}
            </time>
            {raceTime !== null ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{raceTime}</span>
              </>
            ) : null}
            {location !== "" ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{location}</span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:flex-col lg:items-end">
          {isUpcoming ? (
            <div className="sm:text-right">
              <p className="text-subtle text-[11px] font-semibold tracking-[0.18em] uppercase">
                {t("nextRace.startsIn")}
              </p>
              <NextRaceCountdown
                targetIso={startsAt.toISOString()}
                initialNowIso={now.toISOString()}
                locale={locale}
              />
            </div>
          ) : null}
          <Link
            href={`/seasons/${season}/races/${race.round}`}
            className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent inline-flex w-fit items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("nextRace.viewRace")}
          </Link>
        </div>
      </div>
    </section>
  );
}
