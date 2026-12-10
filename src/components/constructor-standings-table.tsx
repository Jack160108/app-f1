"use client";

import Link from "next/link";

import { FavoriteButton } from "./favorite-button";
import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";
import { useI18n } from "./i18n-provider";

import type { ConstructorStanding } from "@/domain";
import { formatNationality, formatPoints } from "@/lib/format";

export function ConstructorStandingsTable({
  constructors,
  season,
}: {
  constructors: readonly ConstructorStanding[];
  season: number;
}) {
  const { locale, t } = useI18n();

  if (constructors.length === 0) {
    return <TableEmptyState message={t("standings.constructorsEmpty")} />;
  }

  return (
    <>
      <p className="text-subtle dark:text-subtle mb-2 text-xs md:hidden">
        {t("common.scrollColumns")}
      </p>
      <div
        role="region"
        aria-label={t("standings.constructorsAria")}
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">
            {t("standings.constructorsCaption")}
          </caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th scope="col" className="w-20 px-4 py-3 font-semibold">
                {t("table.positionShort")}
              </th>
              <th scope="col" className="w-48 px-4 py-3 font-semibold">
                {t("table.constructor")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("table.nationality")}
              </th>
              <th
                scope="col"
                className="w-16 px-4 py-3 text-right font-semibold"
              >
                {t("table.points")}
              </th>
              <th
                scope="col"
                className="w-24 px-4 py-3 text-right font-semibold"
              >
                {t("table.wins")}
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
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/seasons/${season}/constructors/${standing.constructor.id}`}
                        className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {standing.constructor.name}
                      </Link>
                      <FavoriteButton
                        favorite={{
                          kind: "constructor",
                          id: standing.constructor.id,
                          label: standing.constructor.name,
                          season,
                        }}
                      />
                    </div>
                  </div>
                </td>
                <td className="text-muted px-4 py-3">
                  {formatNationality(
                    standing.constructor.nationality,
                    locale,
                  ) ?? "—"}
                </td>
                <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums dark:text-white">
                  {formatPoints(standing.points, locale)}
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
