import type { QualifyingResult } from "@/domain";
import { formatDriverName } from "@/lib/format";

import { TableEmptyState } from "./table-empty-state";

interface QualifyingResultsTableProps {
  results: readonly QualifyingResult[];
}

const CAPTION = "Risultati delle qualifiche";

export function QualifyingResultsTable({
  results,
}: QualifyingResultsTableProps) {
  if (results.length === 0) {
    return (
      <TableEmptyState message="Qualifica non disponibile per questa gara." />
    );
  }

  const sortedResults = [...results].sort(
    (left, right) => left.position - right.position,
  );

  return (
    <div
      role="region"
      aria-label={CAPTION}
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <table className="w-full min-w-[680px] text-left text-sm">
        <caption className="sr-only">{CAPTION}</caption>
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
            <th scope="col" className="px-4 py-3 font-semibold">
              Q1
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Q2
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Q3
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {sortedResults.map((result) => (
            <tr
              key={result.driver.id}
              className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            >
              <td className="px-4 py-3 font-semibold text-zinc-900 tabular-nums dark:text-white">
                {result.position}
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
                </div>
              </td>
              <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                {result.constructor.name}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">
                {result.q1 ?? "—"}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">
                {result.q2 ?? "—"}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-zinc-600 tabular-nums dark:text-zinc-300">
                {result.q3 ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
