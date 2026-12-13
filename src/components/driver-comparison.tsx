import Link from "next/link";

import type { DriverComparison, ComparisonDriverStats } from "@/lib/compare";
import { formatDriverName, formatPoints } from "@/lib/format";
import { DEFAULT_LOCALE, translate, type Locale } from "@/lib/i18n";

import { SectionHeading } from "./ui/section-heading";
import { StatTile } from "./ui/stat-tile";

interface DriverComparisonProps {
  season: number;
  comparison: DriverComparison;
  locale?: Locale;
}

function isWinner(
  winner: "left" | "right" | null,
  side: "left" | "right",
): boolean {
  return winner === side;
}

function positionLabel(
  value: string | number | null,
  locale: Locale,
): string {
  if (value === null || value === "") {
    return translate(locale, "compare.missing");
  }
  return String(value);
}

function StatsCard({
  stats,
  locale,
}: {
  stats: ComparisonDriverStats;
  locale: Locale;
}) {
  return (
    <article className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
      <h3 className="text-ink font-display text-xl font-bold">
        {formatDriverName(stats.driver)}
      </h3>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatTile
          label={translate(locale, "driver.statRaces")}
          value={stats.starts}
        />
        <StatTile
          label={translate(locale, "common.points")}
          value={formatPoints(stats.points, locale)}
        />
        <StatTile label={translate(locale, "common.wins")} value={stats.wins} />
        <StatTile
          label={translate(locale, "driver.statPodiums")}
          value={stats.podiums}
        />
        <StatTile
          label={translate(locale, "compare.poles")}
          value={stats.poles}
        />
        <StatTile
          label={translate(locale, "compare.fastestLaps")}
          value={stats.fastestLaps}
        />
        <StatTile
          label={translate(locale, "compare.retirements")}
          value={stats.retirements}
        />
      </dl>
    </article>
  );
}

export function DriverComparison({
  season,
  comparison,
  locale = DEFAULT_LOCALE,
}: DriverComparisonProps) {
  const leftName = formatDriverName(comparison.left.driver);
  const rightName = formatDriverName(comparison.right.driver);
  const hasRounds = comparison.rounds.length > 0;

  return (
    <div className="mt-8 space-y-8">
      <section aria-labelledby="compare-summary-title">
        <SectionHeading
          id="compare-summary-title"
          eyebrow={translate(locale, "compare.summaryEyebrow")}
          title={translate(locale, "compare.summaryTitle")}
        />
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <StatsCard stats={comparison.left} locale={locale} />
          <StatsCard stats={comparison.right} locale={locale} />
        </div>
      </section>

      <section aria-labelledby="compare-h2h-title">
        <SectionHeading
          id="compare-h2h-title"
          eyebrow={translate(locale, "compare.eyebrow")}
          title={translate(locale, "compare.headToHeadTitle")}
        />
        <div
          role="region"
          aria-label={translate(locale, "compare.headToHeadTitle")}
          tabIndex={0}
          className="border-line bg-surface focus-visible:outline-accent mt-4 overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <table className="text-ink w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">
              {translate(locale, "compare.headToHeadTitle")}
            </caption>
            <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {leftName}
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {translate(locale, "compare.headToHeadTitle")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {rightName}
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  key: "race",
                  label: translate(locale, "compare.raceH2H"),
                  record: comparison.race,
                },
                {
                  key: "qualifying",
                  label: translate(locale, "compare.qualifyingH2H"),
                  record: comparison.qualifying,
                },
              ].map(({ key, label, record }) => (
                <tr
                  key={key}
                  className="border-line border-b last:border-b-0"
                >
                  <td className="text-ink px-4 py-3 text-lg font-semibold tabular-nums">
                    {record.left}
                  </td>
                  <th scope="row" className="text-muted px-4 py-3 font-medium">
                    {label}
                    <span className="text-subtle mt-0.5 block text-xs font-normal">
                      {translate(locale, "compare.compared", {
                        count: record.compared,
                      })}
                    </span>
                  </th>
                  <td className="text-ink px-4 py-3 text-right text-lg font-semibold tabular-nums">
                    {record.right}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="compare-rounds-title">
        <SectionHeading
          id="compare-rounds-title"
          eyebrow={translate(locale, "compare.summaryEyebrow")}
          title={translate(locale, "compare.roundsTitle")}
        />
        {hasRounds ? (
          <div
            role="region"
            aria-label={translate(locale, "compare.roundsTitle")}
            tabIndex={0}
            className="border-line bg-surface focus-visible:outline-accent mt-4 overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <table className="text-ink w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">
                {translate(locale, "compare.roundsTitle")}
              </caption>
              <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
                <tr>
                  <th scope="col" className="w-16 px-4 py-3 font-semibold">
                    {translate(locale, "compare.round")}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    {translate(locale, "table.race")}
                  </th>
                  <th scope="col" className="w-24 px-4 py-3 font-semibold">
                    {leftName} · {translate(locale, "table.race")}
                  </th>
                  <th scope="col" className="w-24 px-4 py-3 font-semibold">
                    {rightName} · {translate(locale, "table.race")}
                  </th>
                  <th scope="col" className="w-24 px-4 py-3 font-semibold">
                    {leftName} · {translate(locale, "compare.qualifyingH2H")}
                  </th>
                  <th scope="col" className="w-24 px-4 py-3 font-semibold">
                    {rightName} · {translate(locale, "compare.qualifyingH2H")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.rounds.map((entry) => (
                  <tr
                    key={entry.round}
                    className="border-line hover:bg-surface-muted/70 border-b transition-colors last:border-b-0"
                  >
                    <td className="text-muted px-4 py-3 font-semibold tabular-nums">
                      {entry.round}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/seasons/${season}/races/${entry.round}`}
                        className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {entry.race.name}
                      </Link>
                    </td>
                    <td
                      className={`px-4 py-3 tabular-nums ${
                        isWinner(entry.raceWinner, "left")
                          ? "text-accent font-semibold"
                          : "text-muted"
                      }`}
                    >
                      {positionLabel(entry.leftRace?.positionText ?? null, locale)}
                    </td>
                    <td
                      className={`px-4 py-3 tabular-nums ${
                        isWinner(entry.raceWinner, "right")
                          ? "text-accent font-semibold"
                          : "text-muted"
                      }`}
                    >
                      {positionLabel(entry.rightRace?.positionText ?? null, locale)}
                    </td>
                    <td
                      className={`px-4 py-3 tabular-nums ${
                        isWinner(entry.qualifyingWinner, "left")
                          ? "text-accent font-semibold"
                          : "text-muted"
                      }`}
                    >
                      {positionLabel(entry.leftQualifying?.position ?? null, locale)}
                    </td>
                    <td
                      className={`px-4 py-3 tabular-nums ${
                        isWinner(entry.qualifyingWinner, "right")
                          ? "text-accent font-semibold"
                          : "text-muted"
                      }`}
                    >
                      {positionLabel(entry.rightQualifying?.position ?? null, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted mt-4 text-sm">
            {translate(locale, "compare.noRounds")}
          </p>
        )}
      </section>
    </div>
  );
}
