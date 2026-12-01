"use client";

import { formatPoints, formatDriverName } from "@/lib/format";
import type { DriverStanding } from "@/domain";

function formatPosition(position: number | null): string {
  if (position === null) {
    return "—";
  }
  return String(position);
}

export function DriverStandingsTable({ drivers }: { drivers: readonly DriverStanding[] }) {
  if (drivers.length === 0) {
    return (
      <div className="table-empty-state">
        <p>Nessun dato disponibile per questa stagione.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-zinc-900 dark:text-zinc-100">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-800">
            <th scope="col" className="text-left w-20 py-3 px-4 font-semibold text-zinc-500 dark:text-zinc-400">
              Posizione
            </th>
            <th scope="col" className="text-left w-40 py-3 px-4 font-semibold text-zinc-500 dark:text-zinc-400">
              Pilota
            </th>
            <th scope="col" className="text-left w-24 py-3 px-4 font-semibold text-zinc-500 dark:text-zinc-400">
              Team
            </th>
            <th scope="col" className="text-left w-16 py-3 px-4 font-semibold text-zinc-500 dark:text-zinc-400">
              Punti
            </th>
            <th scope="col" className="text-left w-24 py-3 px-4 font-semibold text-zinc-500 dark:text-zinc-400">
              Vittorie
            </th>
          </tr>
        </thead>
        <tbody>
          {drivers.map((standing) => (
            <tr
              key={standing.driver.id}
              className="border-b border-zinc-100 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <td className="py-3 px-4 font-medium" aria-sort="none">
                {formatPosition(standing.position)}
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold" aria-hidden="true">
                    {standing.driver.code ?? standing.driver.firstName.slice(0, 1)}
                  </span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatDriverName(standing.driver)}
                  </span>
                </div>
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full" aria-hidden="true">
                    {standing.constructor.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {standing.constructor.name}
                  </span>
                </div>
              </td>
              <td className="py-3 px-4 font-medium text-zinc-500 dark:text-zinc-400">
                {formatPoints(standing.points)}
              </td>
              <td className="py-3 px-4 font-medium text-zinc-500 dark:text-zinc-400">
                {standing.wins}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}