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
    <div>
      <div
        role="region"
        aria-label={caption}
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="w-full min-w-[860px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th
                scope="col"
                className="w-14 px-3 py-3 text-center font-semibold"
              >
                Pos
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Pilota
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Team
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Griglia
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Giri
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Tempo / Distacco
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Stato
              </th>
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Punti
              </th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {results.map((result) => {
              const isFastest = result.driver.id === fastestLapDriverId;

              return (
                <tr
                  key={result.driver.id}
                  className={
                    isFastest
                      ? "bg-purple-50/70 dark:bg-purple-500/10"
                      : "hover:bg-surface-muted/70 transition-colors"
                  }
                >
                  <td className="px-3 py-3.5 text-center">
                    <PositionBadge
                      positionText={result.positionText}
                      position={result.position}
                    />
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {result.number !== null && result.number !== undefined ? (
                        <span className="text-subtle font-mono text-[10px] tabular-nums">
                          #{result.number}
                        </span>
                      ) : null}
                      <span className="text-ink font-semibold whitespace-nowrap">
                        {formatDriverName(result.driver)}
                      </span>
                      {result.driver.code !== null &&
                      result.driver.code !== undefined ? (
                        <span className="text-subtle font-mono text-[10px]">
                          {result.driver.code}
                        </span>
                      ) : null}
                      {isFastest ? <FastestLapBadge /> : null}
                    </div>
                    {isFastest &&
                    result.fastestLap?.time !== null &&
                    result.fastestLap?.time !== undefined ? (
                      <p className="mt-0.5 text-[11px] text-purple-700 dark:text-purple-300">
                        GV {result.fastestLap.time.time}
                        {result.fastestLap.lap !== null
                          ? ` · giro ${result.fastestLap.lap}`
                          : ""}
                        {result.fastestLap.averageSpeed !== null &&
                        result.fastestLap.averageSpeed !== undefined
                          ? ` · ${result.fastestLap.averageSpeed.toFixed(1)} km/h`
                          : ""}
                      </p>
                    ) : null}
                  </td>
                  <td className="text-muted px-3 py-3.5 whitespace-nowrap">
                    {result.constructor.name}
                  </td>
                  <td className="text-muted px-3 py-3.5 text-right tabular-nums">
                    {result.grid ?? "—"}
                  </td>
                  <td className="text-muted px-3 py-3.5 text-right tabular-nums">
                    {result.laps ?? "—"}
                  </td>
                  <td className="text-muted px-3 py-3.5 whitespace-nowrap tabular-nums">
                    {result.time?.time ?? "—"}
                  </td>
                  <td className="text-muted px-3 py-3.5">
                    {formatRaceStatus(result.status)}
                  </td>
                  <td className="text-ink px-3 py-3.5 text-right font-semibold tabular-nums">
                    {formatPoints(result.points)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-subtle mt-1.5 px-1 text-[11px] lg:hidden">
        Scorri orizzontalmente per vedere tutte le colonne.
      </p>
    </div>
  );
}

function PositionBadge({
  positionText,
  position,
}: {
  positionText: string;
  position: number | null;
}) {
  const isPodium = position !== null && position <= 3;

  return (
    <span
      className={`font-display inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-sm font-bold tabular-nums ${
        isPodium ? "bg-accent-soft text-accent" : "bg-surface-muted text-ink"
      }`}
    >
      {positionText}
    </span>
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
