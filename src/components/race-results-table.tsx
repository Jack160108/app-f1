import type { RaceResult } from "@/domain";
import { formatDriverName, formatPoints, formatRaceStatus } from "@/lib/format";
import { findFastestLapDriverId } from "@/lib/results";

import { TableEmptyState } from "./table-empty-state";

interface RaceResultsTableProps {
  results: readonly RaceResult[];
  caption: string;
  emptyMessage: string;
}

export function RaceResultsTable({
  results,
  caption,
  emptyMessage,
}: RaceResultsTableProps) {
  if (results.length === 0) {
    return <TableEmptyState message={emptyMessage} />;
  }

  const fastestLapDriverId = findFastestLapDriverId(results);

  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <table className="w-full min-w-[760px] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs tracking-wide text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">
              Pos
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Pilota
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Team
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Giri
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Tempo / Distacco
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Stato
            </th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">
              Punti
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {results.map((result) => {
            const isFastest = result.driver.id === fastestLapDriverId;

            return (
              <tr
                key={result.driver.id}
                className={
                  isFastest
                    ? "bg-purple-50/80 dark:bg-purple-500/10"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                }
              >
                <td className="px-4 py-3 font-semibold text-zinc-900 tabular-nums dark:text-white">
                  {result.positionText}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium whitespace-nowrap text-zinc-900 dark:text-white">
                      {formatDriverName(result.driver)}
                    </span>
                    {result.driver.code !== null &&
                    result.driver.code !== undefined ? (
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {result.driver.code}
                      </span>
                    ) : null}
                    {isFastest ? <FastestLapBadge /> : null}
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                  {result.constructor.name}
                </td>
                <td className="px-4 py-3 text-right text-zinc-600 tabular-nums dark:text-zinc-300">
                  {result.laps ?? "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">
                  {result.time?.time ?? "—"}
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                  {formatRaceStatus(result.status)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-zinc-900 tabular-nums dark:text-white">
                  {formatPoints(result.points)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FastestLapBadge() {
  return (
    <span
      title="Giro più veloce"
      className="inline-flex shrink-0 items-center rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
    >
      <span aria-hidden="true">GV</span>
      <span className="sr-only">Giro più veloce</span>
    </span>
  );
}
