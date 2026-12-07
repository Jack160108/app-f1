"use client";

import type { QualifyingResult } from "@/domain";
import { formatDriverName } from "@/lib/format";

import { TableEmptyState } from "./table-empty-state";
import { useI18n } from "./i18n-provider";

interface QualifyingResultsTableProps {
  results: readonly QualifyingResult[];
}

export function QualifyingResultsTable({
  results,
}: QualifyingResultsTableProps) {
  const { t } = useI18n();

  if (results.length === 0) {
    return <TableEmptyState message={t("table.qualifyingEmpty")} />;
  }

  const sortedResults = [...results].sort(
    (left, right) => left.position - right.position,
  );

  return (
    <div>
      <div
        role="region"
        aria-label={t("table.qualifyingCaption")}
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">
            {t("table.qualifyingCaption")}
          </caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th
                scope="col"
                className="w-14 px-3 py-3 text-center font-semibold"
              >
                {t("table.position")}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t("table.driver")}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                {t("table.team")}
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Q1
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Q2
              </th>
              <th scope="col" className="px-3 py-3 font-semibold">
                Q3
              </th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {sortedResults.map((result) => (
              <tr
                key={result.driver.id}
                className="hover:bg-surface-muted/70 transition-colors"
              >
                <td className="px-3 py-3.5 text-center">
                  <span
                    className={`font-display inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-sm font-bold tabular-nums ${
                      result.position <= 3
                        ? "bg-accent-soft text-accent"
                        : "bg-surface-muted text-ink"
                    }`}
                  >
                    {result.position}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink font-semibold whitespace-nowrap">
                      {formatDriverName(result.driver)}
                    </span>
                    {result.number !== null ? (
                      <span className="text-subtle font-mono text-[10px] tabular-nums">
                        #{result.number}
                      </span>
                    ) : null}
                    {result.driver.code !== null &&
                    result.driver.code !== undefined ? (
                      <span className="text-subtle font-mono text-[10px]">
                        {result.driver.code}
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="text-muted px-3 py-3.5 whitespace-nowrap">
                  {result.constructor.name}
                </td>
                <td className="text-muted px-3 py-3.5 whitespace-nowrap tabular-nums">
                  {result.q1 ?? "—"}
                </td>
                <td className="text-muted px-3 py-3.5 whitespace-nowrap tabular-nums">
                  {result.q2 ?? "—"}
                </td>
                <td className="text-muted px-3 py-3.5 whitespace-nowrap tabular-nums">
                  {result.q3 ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-subtle mt-1.5 px-1 text-[11px] lg:hidden">
        {t("common.scrollColumnsHorizontal")}
      </p>
    </div>
  );
}
