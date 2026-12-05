"use client";

import Link from "next/link";

import type { ConstructorStanding } from "@/domain";
import { formatPoints } from "@/lib/format";

import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";

export function ConstructorStandingsTable({
  constructors,
  season,
}: {
  constructors: readonly ConstructorStanding[];
  season: number;
}) {
  if (constructors.length === 0) {
    return (
      <TableEmptyState message="Nessuna classifica costruttori per questa stagione." />
    );
  }

  return (
    <>
      <p className="text-subtle dark:text-subtle mb-2 text-xs md:hidden">
        Scorri per vedere tutte le colonne.
      </p>
      <div
        role="region"
        aria-label="Classifica costruttori"
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Classifica costruttori</caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th scope="col" className="w-20 px-4 py-3 font-semibold">
                Pos.
              </th>
              <th scope="col" className="w-48 px-4 py-3 font-semibold">
                Costruttore
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Nazionalità
              </th>
              <th
                scope="col"
                className="w-16 px-4 py-3 text-right font-semibold"
              >
                Punti
              </th>
              <th
                scope="col"
                className="w-24 px-4 py-3 text-right font-semibold"
              >
                Vittorie
              </th>
            </tr>
          </thead>
          <tbody>
            {constructors.map((standing) => (
              <tr
                key={standing.constructor.id}
                className="border-line hover:bg-surface-muted/70 border-b transition-colors last:border-b-0"
              >
                <td className="px-4 py-3">
                  <StandingsPosition position={standing.position} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="bg-surface-muted text-muted ring-line flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ring-1"
                      aria-hidden="true"
                    >
                      {standing.constructor.name.slice(0, 2).toUpperCase()}
                    </span>
                    <Link
                      href={`/seasons/${season}/constructors/${standing.constructor.id}`}
                      className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {standing.constructor.name}
                    </Link>
                  </div>
                </td>
                <td className="text-muted px-4 py-3">
                  {standing.constructor.nationality ?? "—"}
                </td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums dark:text-white">
                  {formatPoints(standing.points)}
                </td>
                <td className="text-muted px-4 py-3 text-right tabular-nums">
                  {standing.wins}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
