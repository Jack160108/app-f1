import Link from "next/link";

import type { Race } from "@/domain";
import {
  formatCircuitLocation,
  formatRaceDate,
  formatRaceTime,
} from "@/lib/format";
import { DEFAULT_LOCALE, translate, type Locale } from "@/lib/i18n";

import { TableEmptyState } from "./table-empty-state";

interface RaceCalendarProps {
  season: number;
  races: readonly Race[];
  locale?: Locale;
}

export function RaceCalendar({
  season,
  races,
  locale = DEFAULT_LOCALE,
}: RaceCalendarProps) {
  if (races.length === 0) {
    return <TableEmptyState message={translate(locale, "raceCalendar.empty")} />;
  }

  const sortedRaces = [...races].sort(
    (left, right) => left.round - right.round,
  );

  return (
    <ol className="border-line bg-surface overflow-hidden rounded-2xl border shadow-sm">
      {sortedRaces.map((race) => {
        const raceTime = formatRaceTime(race.date, race.time, locale);
        const circuitLocation = formatCircuitLocation(race.circuit, locale);

        return (
          <li key={race.round} className="border-line border-b last:border-b-0">
            <div
              className="group hover:bg-surface-muted focus-within:bg-surface-muted flex items-center gap-3 px-4 py-4 transition sm:gap-5 sm:px-5"
            >
              <span className="border-line bg-surface-muted font-display text-muted group-hover:border-accent group-hover:bg-accent group-hover:text-accent-contrast group-focus-visible:border-accent group-focus-visible:bg-accent group-focus-visible:text-accent-contrast flex size-10 shrink-0 items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition">
                <span className="sr-only">
                  {translate(locale, "raceCalendar.roundSr")}
                </span>
                {race.round}
              </span>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/seasons/${season}/races/${race.round}`}
                  className="text-ink hover:text-accent focus-visible:outline-accent block focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <p className="leading-snug font-semibold">{race.name}</p>
                </Link>
                <Link
                  href={`/circuits/${race.circuit.id}`}
                  className="text-muted hover:text-accent focus-visible:outline-accent block focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <p className="mt-0.5 text-sm leading-snug">{race.circuit.name}</p>
                </Link>
                <div className="text-subtle dark:text-subtle mt-1.5 space-y-0.5 text-xs sm:hidden">
                  <p className="flex flex-wrap items-center gap-x-1.5">
                    <time dateTime={race.date}>
                      {formatRaceDate(race.date, locale)}
                    </time>
                    {raceTime !== null ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{raceTime}</span>
                      </>
                    ) : null}
                  </p>
                  {circuitLocation !== "" ? <p>{circuitLocation}</p> : null}
                </div>
              </div>

              <div className="hidden w-44 shrink-0 text-right sm:block">
                <time
                  dateTime={race.date}
                  className="text-ink block text-sm font-semibold tabular-nums"
                >
                  {formatRaceDate(race.date, locale)}
                </time>
                <span className="text-subtle mt-0.5 block text-xs">
                  {raceTime !== null ? `${raceTime} · ` : ""}
                  {circuitLocation}
                </span>
              </div>

              <Link
                href={`/seasons/${season}/races/${race.round}`}
                aria-label={translate(locale, "raceCalendar.openRace", { race: race.name })}
                className="text-subtle group-hover:text-accent size-4 shrink-0 transition group-hover:translate-x-0.5 focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full p-1"
              >
                <ChevronRightIcon />
              </Link>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}