import Link from "next/link";

import type { DriverSeasonResult } from "@/domain";
import { formatPoints, formatRaceDate, formatRaceStatus } from "@/lib/format";

import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";

interface DriverSeasonTableProps {
  season: number;
  entries: readonly DriverSeasonResult[];
}

export function DriverSeasonTable({ season, entries }: DriverSeasonTableProps) {
  if (entries.length === 0) {
    return (
      <TableEmptyState message="Nessun risultato per questo pilota in questa stagione." />
    );
  }

  return (
    <>
      <p className="text-subtle mb-2 text-xs md:hidden">
        Scorri per vedere tutte le colonne.
      </p>
      <div
        role="region"
        aria-label="Risultati stagionali del pilota"
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">
            Risultati del pilota nella stagione {season}
          </caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th scope="col" className="w-16 px-4 py-3 font-semibold">
                Round
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Gara
              </th>
              <th scope="col" className="w-32 px-4 py-3 font-semibold">
                Data
              </th>
              <th scope="col" className="w-20 px-4 py-3 font-semibold">
                Pos.
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Stato
              </th>
              <th scope="col" className="w-20 px-4 py-3 text-right font-semibold">
                Punti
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
                  {formatRaceDate(race.date)}
                </td>
                <td className="px-4 py-3">
                  <StandingsPosition position={result.position} />
                </td>
                <td className="text-muted px-4 py-3">
                  {formatRaceStatus(result.status)}
                </td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums">
                  {formatPoints(result.points)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
