import Link from "next/link";

import type { Race } from "@/domain";
import { formatCircuitLocation, formatRaceDate } from "@/lib/format";

interface RaceCalendarProps {
  season: number;
  races: readonly Race[];
}

export function RaceCalendar({ season, races }: RaceCalendarProps) {
  if (races.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        Nessuna gara in calendario per questa stagione.
      </p>
    );
  }

  const sortedRaces = [...races].sort(
    (left, right) => left.round - right.round,
  );

  return (
    <ol className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      {sortedRaces.map((race) => (
        <li
          key={race.round}
          className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-800"
        >
          <Link
            href={`/seasons/${season}/races/${race.round}`}
            className="group flex items-center gap-3 px-4 py-4 transition hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-600 sm:gap-5 sm:px-5"
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-bold text-zinc-700 tabular-nums transition group-hover:bg-red-600 group-hover:text-white sm:size-10 dark:bg-zinc-800 dark:text-zinc-200"
            >
              {race.round}
            </span>

            <div className="min-w-0 flex-1">
              <p className="leading-snug font-semibold text-zinc-900 dark:text-white">
                {race.name}
              </p>
              <p className="truncate text-sm text-zinc-600 dark:text-zinc-400">
                {race.circuit.name}
              </p>
              <p className="mt-1 truncate text-xs text-zinc-500 sm:hidden dark:text-zinc-400">
                <time dateTime={race.date}>{formatRaceDate(race.date)}</time>
                <span aria-hidden="true"> · </span>
                {formatCircuitLocation(race.circuit)}
              </p>
            </div>

            <div className="hidden shrink-0 text-right sm:block">
              <time
                dateTime={race.date}
                className="block text-sm font-medium text-zinc-700 tabular-nums dark:text-zinc-200"
              >
                {formatRaceDate(race.date)}
              </time>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                {formatCircuitLocation(race.circuit)}
              </span>
            </div>

            <ChevronRightIcon className="size-4 shrink-0 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-red-600" />
          </Link>
        </li>
      ))}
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
