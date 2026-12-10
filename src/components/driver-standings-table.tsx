"use client";

import Link from "next/link";

import { FavoriteButton } from "./favorite-button";
import { StandingsPosition } from "./standings-position";
import { TableEmptyState } from "./table-empty-state";
import { useI18n } from "./i18n-provider";

import type { Driver, DriverStanding } from "@/domain";
import {
  formatBirthDate,
  formatDriverName,
  formatNationality,
  formatPoints,
} from "@/lib/format";

function driverMonogram(driver: Driver): string {
  if (driver.code !== null && driver.code !== undefined) {
    return driver.code;
  }
  return `${driver.firstName.slice(0, 1)}${driver.lastName.slice(0, 1)}`.toUpperCase();
}

export function DriverStandingsTable({
  drivers,
  season,
}: {
  drivers: readonly DriverStanding[];
  season: number;
}) {
  const { locale, t } = useI18n();

  if (drivers.length === 0) {
    return <TableEmptyState message={t("standings.driversEmpty")} />;
  }

  return (
    <>
      <p className="text-subtle dark:text-subtle mb-2 text-xs md:hidden">
        {t("common.scrollColumns")}
      </p>
      <div
        role="region"
        aria-label={t("standings.driversAria")}
        tabIndex={0}
        className="border-line bg-surface focus-visible:outline-accent overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <table className="text-ink w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">
            {t("standings.driversCaption")}
          </caption>
          <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
            <tr>
              <th scope="col" className="w-20 px-4 py-3 font-semibold">
                {t("table.positionShort")}
              </th>
              <th scope="col" className="w-52 px-4 py-3 font-semibold">
                {t("table.driver")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("table.team")}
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
            {drivers.map((standing) => {
              const team = standing.constructors
                .map((constructor) => constructor.name)
                .join(", ");
              const firstConstructor = standing.constructors[0];

              return (
                <tr
                  key={standing.driver.id}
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
                        {driverMonogram(standing.driver)}
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/seasons/${season}/drivers/${standing.driver.id}`}
                          className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {formatDriverName(standing.driver)}
                        </Link>
                        <FavoriteButton
                          favorite={{
                            kind: "driver",
                            id: standing.driver.id,
                            label: formatDriverName(standing.driver),
                            season,
                            detail: firstConstructor?.name,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {firstConstructor !== undefined ? (
                      <Link
                        href={`/seasons/${season}/constructors/${firstConstructor.id}`}
                        className="text-muted hover:text-accent focus-visible:outline-accent rounded-sm font-medium whitespace-nowrap hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {team === "" ? "—" : team}
                      </Link>
                    ) : (
                      <span className="text-muted whitespace-nowrap">
                        {team === "" ? "—" : team}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-muted block">
                      {formatNationality(standing.driver.nationality, locale) ??
                        "—"}
                    </span>
                    {standing.driver.dateOfBirth !== null &&
                    standing.driver.dateOfBirth !== undefined ? (
                      <span className="text-subtle mt-0.5 block text-xs">
                        {t("table.bornOn", {
                          date: formatBirthDate(
                            standing.driver.dateOfBirth,
                            locale,
                          ),
                        })}
                      </span>
                    ) : null}
                  </td>
                  <td className="text-ink px-4 py-3 text-right font-semibold tabular-nums dark:text-white">
                    {formatPoints(standing.points, locale)}
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {standing.wins}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
