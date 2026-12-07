import Link from "next/link";

import type { DriverSeasonResult } from "@/domain";
import { formatPoints, formatRaceDate, formatRaceStatus } from "@/lib/format";
import { DEFAULT_LOCALE, translate, type Locale } from "@/lib/i18n";

import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";

interface DriverSeasonTableProps {
  season: number;
  entries: readonly DriverSeasonResult[];
  locale?: Locale;
}

export function DriverSeasonTable({
  season,
  entries,
  locale = DEFAULT_LOCALE,
}: DriverSeasonTableProps) {
  if (entries.length === 0) {
    return <TableEmptyState message={translate(locale, "table.driverEmpty")} />;
  }

  return (
    <>
      <p className="text-subtle mb-2 text-xs md:hidden">
        {translate(locale, "common.scrollColumns")}
      </p>
      <div
        role="region"
        aria-label={translate(locale, "table.driverSeasonAria")}
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">
            {translate(locale, "table.driverSeasonCaption", { season })}
          </caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th scope="col" className="w-16 px-4 py-3 font-semibold">
                {translate(locale, "table.round")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {translate(locale, "table.race")}
              </th>
              <th scope="col" className="w-32 px-4 py-3 font-semibold">
                {translate(locale, "table.date")}
              </th>
              <th scope="col" className="w-20 px-4 py-3 font-semibold">
                {translate(locale, "table.positionShort")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {translate(locale, "table.status")}
              </th>
              <th scope="col" className="w-20 px-4 py-3 text-right font-semibold">
                {translate(locale, "table.points")}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map(({ race, result }) => (
              <tr
                key={race.round}
                className="border-line hover:bg-surface-muted/70 border-b transition-colors last:border-b-0"
              >
                <td className="text-muted px-4 py-3 font-semibold tabular-nums">
                  {race.round}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/seasons/${season}/races/${race.round}`}
                    className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {race.name}
                  </Link>
                  <span className="text-subtle block text-xs">
                    {race.circuit.name}
                  </span>
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">
                  {formatRaceDate(race.date, locale)}
                </td>
                <td className="px-4 py-3">
                  <StandingsPosition position={result.position} />
                </td>
                <td className="text-muted px-4 py-3">
                  {formatRaceStatus(result.status, locale)}
                </td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums">
                  {formatPoints(result.points, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
