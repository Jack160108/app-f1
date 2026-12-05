import Link from "next/link";

import type { ConstructorSeasonResult } from "@/domain";
import { formatPoints, formatRaceDate } from "@/lib/format";

import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";

interface ConstructorSeasonTableProps {
  season: number;
  entries: readonly ConstructorSeasonResult[];
}

function bestPosition(entry: ConstructorSeasonResult): number | null {
  let best: number | null = null;
  for (const result of entry.results) {
    if (result.position === null) {
      continue;
    }
    if (best === null || result.position < best) {
      best = result.position;
    }
  }
  return best;
}

function totalPoints(entry: ConstructorSeasonResult): number {
  return entry.results.reduce((sum, result) => sum + result.points, 0);
}

function driverNames(entry: ConstructorSeasonResult): string {
  return entry.results
    .map((result) => `${result.driver.firstName} ${result.driver.lastName}`)
    .join(" · ");
}

export function ConstructorSeasonTable({
  season,
  entries,
}: ConstructorSeasonTableProps) {
  if (entries.length === 0) {
    return (
      <TableEmptyState message="Nessun risultato per questo costruttore in questa stagione." />
    );
  }

  return (
    <>
      <p className="text-subtle mb-2 text-xs md:hidden">
        Scorri per vedere tutte le colonne.
      </p>
      <div
        role="region"
        aria-label="Risultati stagionali del costruttore"
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">
            Risultati del costruttore nella stagione {season}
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
              <th scope="col" className="w-24 px-4 py-3 font-semibold">
                Miglior pos.
              </th>
              <th scope="col" className="w-20 px-4 py-3 text-right font-semibold">
                Punti
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Piloti
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr
                key={entry.race.round}
                className="border-line hover:bg-surface-muted/70 border-b transition-colors last:border-b-0"
              >
                <td className="text-muted px-4 py-3 font-semibold tabular-nums">
                  {entry.race.round}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/seasons/${season}/races/${entry.race.round}`}
                    className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {entry.race.name}
                  </Link>
                  <span className="text-subtle block text-xs">
                    {entry.race.circuit.name}
                  </span>
                </td>
                <td className="text-muted px-4 py-3 whitespace-nowrap">
                  {formatRaceDate(entry.race.date)}
                </td>
                <td className="px-4 py-3">
                  <StandingsPosition position={bestPosition(entry)} />
                </td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums">
                  {formatPoints(totalPoints(entry))}
                </td>
                <td className="text-muted px-4 py-3">{driverNames(entry)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
