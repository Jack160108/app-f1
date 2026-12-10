"use client";

import { useMemo, useState } from "react";

import { useI18n } from "./i18n-provider";
import { SectionHeading } from "./ui/section-heading";

import type {
  ChampionshipProgression,
  ConstructorChampionshipProgression,
  DriverChampionshipProgression,
} from "@/domain";

const SERIES_COLORS = [
  "#e10600",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4d7c0f",
  "#ea580c",
  "#0f766e",
] as const;

const TOP_OPTIONS = [5, 10] as const;

const CHART_WIDTH = 760;
const CHART_HEIGHT = 340;
const PADDING = { top: 16, right: 16, bottom: 36, left: 48 } as const;
const PLOT_WIDTH = CHART_WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = CHART_HEIGHT - PADDING.top - PADDING.bottom;

interface Series {
  key: string;
  label: string;
  color: string;
  points: { round: number; totalPoints: number; position: number | null }[];
}

type Kind = "drivers" | "constructors";

function driverSeries(
  entries: readonly DriverChampionshipProgression[],
): Series[] {
  return entries.map((entry, index) => ({
    key: entry.driver.id,
    label: `${entry.driver.firstName} ${entry.driver.lastName}`,
    color: SERIES_COLORS[index % SERIES_COLORS.length],
    points: entry.progression.map((point) => ({
      round: point.round,
      totalPoints: point.totalPoints,
      position: point.position,
    })),
  }));
}

function constructorSeries(
  entries: readonly ConstructorChampionshipProgression[],
): Series[] {
  return entries.map((entry, index) => ({
    key: entry.constructor.id,
    label: entry.constructor.name,
    color: SERIES_COLORS[index % SERIES_COLORS.length],
    points: entry.progression.map((point) => ({
      round: point.round,
      totalPoints: point.totalPoints,
      position: point.position,
    })),
  }));
}

function lastTotal(series: Series): number {
  return series.points[series.points.length - 1]?.totalPoints ?? 0;
}

function niceMax(value: number): number {
  if (value <= 0) {
    return 10;
  }
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function xFor(round: number, totalRounds: number): number {
  if (totalRounds <= 1) {
    return PADDING.left + PLOT_WIDTH / 2;
  }
  const ratio = (round - 1) / (totalRounds - 1);
  return PADDING.left + ratio * PLOT_WIDTH;
}

function yFor(points: number, maxPoints: number): number {
  const ratio = maxPoints <= 0 ? 0 : points / maxPoints;
  return PADDING.top + PLOT_HEIGHT - ratio * PLOT_HEIGHT;
}

function polylinePoints(
  series: Series,
  totalRounds: number,
  maxPoints: number,
): string {
  return series.points
    .map(
      (point) =>
        `${xFor(point.round, totalRounds).toFixed(1)},${yFor(
          point.totalPoints,
          maxPoints,
        ).toFixed(1)}`,
    )
    .join(" ");
}

export function ChampionshipChart({
  progression,
}: {
  progression: ChampionshipProgression;
}) {
  const { t } = useI18n();
  const [kind, setKind] = useState<Kind>("drivers");
  const [top, setTop] = useState<number>(TOP_OPTIONS[0]);

  const { series, totalRounds } = useMemo(() => {
    const all =
      kind === "drivers"
        ? driverSeries(progression.drivers)
        : constructorSeries(progression.constructors);
    const sorted = [...all].sort((a, b) => lastTotal(b) - lastTotal(a));
    return {
      series: sorted.slice(0, top),
      totalRounds: progression.totalRounds,
    };
  }, [kind, top, progression]);

  const maxPoints = useMemo(() => {
    const peak = series.reduce(
      (max, entry) =>
        Math.max(max, ...entry.points.map((point) => point.totalPoints)),
      0,
    );
    return niceMax(peak);
  }, [series]);

  const yTicks = useMemo(() => {
    const count = 4;
    return Array.from({ length: count + 1 }, (_, index) => {
      const value = (maxPoints / count) * index;
      return { value, y: yFor(value, maxPoints) };
    });
  }, [maxPoints]);

  if (series.length === 0 || totalRounds === 0) {
    return null;
  }

  const ariaLabel =
    kind === "drivers"
      ? t("chart.ariaDrivers", { season: progression.season })
      : t("chart.ariaConstructors", { season: progression.season });

  const headingId = "championship-chart-title";

  return (
    <section aria-labelledby={headingId} className="mt-8">
      <SectionHeading
        id={headingId}
        eyebrow={t("chart.eyebrow")}
        title={t("chart.title")}
        description={t("chart.description")}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={t("chart.tabGroupAria")}
              className="border-line bg-surface-muted inline-flex rounded-lg border p-0.5"
            >
              {(["drivers", "constructors"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setKind(option)}
                  aria-pressed={kind === option}
                  className={`focus-visible:outline-accent rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    kind === option
                      ? "bg-surface text-ink shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {option === "drivers"
                    ? t("chart.tabDrivers")
                    : t("chart.tabConstructors")}
                </button>
              ))}
            </div>
            <label className="text-muted inline-flex items-center gap-2 text-xs font-medium">
              <span>{t("chart.topLabel")}</span>
              <select
                value={top}
                onChange={(event) => setTop(Number(event.target.value))}
                className="border-line bg-surface text-ink focus-visible:outline-accent rounded-md border px-2 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {TOP_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>
        }
      />

      <div className="border-line bg-surface mt-4 rounded-2xl border p-4 shadow-sm sm:p-5">
        <figure
          role="img"
          aria-label={ariaLabel}
          className="m-0 overflow-x-auto"
        >
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className="text-line-strong h-auto w-full min-w-[520px]"
            role="presentation"
            focusable="false"
          >
            {yTicks.map((tick) => (
              <g key={`y-${tick.value}`}>
                <line
                  x1={PADDING.left}
                  x2={CHART_WIDTH - PADDING.right}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="currentColor"
                  strokeWidth={1}
                  opacity={0.25}
                />
                <text
                  x={PADDING.left - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-current text-[10px]"
                  fill="currentColor"
                  opacity={0.7}
                >
                  {Math.round(tick.value)}
                </text>
              </g>
            ))}

            <line
              x1={PADDING.left}
              x2={CHART_WIDTH - PADDING.right}
              y1={PADDING.top + PLOT_HEIGHT}
              y2={PADDING.top + PLOT_HEIGHT}
              stroke="currentColor"
              strokeWidth={1}
              opacity={0.4}
            />

            {Array.from({ length: totalRounds }, (_, index) => index + 1).map(
              (round) => {
                const showLabel =
                  totalRounds <= 12 ||
                  round === 1 ||
                  round === totalRounds ||
                  round % Math.ceil(totalRounds / 10) === 0;
                if (!showLabel) {
                  return null;
                }
                return (
                  <text
                    key={`x-${round}`}
                    x={xFor(round, totalRounds)}
                    y={CHART_HEIGHT - PADDING.bottom + 18}
                    textAnchor="middle"
                    className="fill-current text-[10px]"
                    fill="currentColor"
                    opacity={0.7}
                  >
                    {round}
                  </text>
                );
              },
            )}

            {series.map((entry) => (
              <g key={entry.key}>
                <polyline
                  points={polylinePoints(entry, totalRounds, maxPoints)}
                  fill="none"
                  stroke={entry.color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {entry.points.map((point) => (
                  <circle
                    key={`${entry.key}-${point.round}`}
                    cx={xFor(point.round, totalRounds)}
                    cy={yFor(point.totalPoints, maxPoints)}
                    r={2.5}
                    fill={entry.color}
                  />
                ))}
              </g>
            ))}
          </svg>
        </figure>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
          {series.map((entry) => (
            <li
              key={entry.key}
              className="text-muted inline-flex items-center gap-2 text-xs font-medium"
            >
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-ink">{entry.label}</span>
              <span className="text-subtle tabular-nums">
                {lastTotal(entry)}
              </span>
            </li>
          ))}
        </ul>

        <details className="mt-4">
          <summary className="text-muted hover:text-ink focus-visible:outline-accent cursor-pointer rounded-sm text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
            {t("chart.tableSummary")}
          </summary>
          <div className="mt-3 overflow-x-auto">
            <table className="text-ink w-full min-w-[520px] text-left text-xs">
              <caption className="sr-only">
                {kind === "drivers"
                  ? t("chart.captionDrivers", { season: progression.season })
                  : t("chart.captionConstructors", {
                      season: progression.season,
                    })}
              </caption>
              <thead className="border-line border-b">
                <tr>
                  <th scope="col" className="px-2 py-2 font-semibold">
                    {kind === "drivers"
                      ? t("table.driver")
                      : t("table.constructor")}
                  </th>
                  {Array.from(
                    { length: totalRounds },
                    (_, index) => index + 1,
                  ).map((round) => (
                    <th
                      key={`head-${round}`}
                      scope="col"
                      className="px-2 py-2 text-right font-semibold tabular-nums"
                    >
                      R{round}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {series.map((entry) => {
                  const byRound = new Map(
                    entry.points.map((point) => [
                      point.round,
                      point.totalPoints,
                    ]),
                  );
                  return (
                    <tr
                      key={`row-${entry.key}`}
                      className="border-line border-b last:border-b-0"
                    >
                      <th
                        scope="row"
                        className="px-2 py-2 text-left font-medium"
                      >
                        {entry.label}
                      </th>
                      {Array.from(
                        { length: totalRounds },
                        (_, index) => index + 1,
                      ).map((round) => (
                        <td
                          key={`cell-${entry.key}-${round}`}
                          className="text-muted px-2 py-2 text-right tabular-nums"
                        >
                          {byRound.get(round) ?? "—"}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
