"use client";

import { useEffect, useState } from "react";

import type { PitStop, RaceResult } from "@/domain";
import { formatDriverName } from "@/lib/format";
import { parseLapTimeToMillis } from "@/lib/results";

import { SectionHeading } from "./ui/section-heading";

interface RaceTimingProps {
  season: number;
  round: number;
  results: readonly RaceResult[];
}

type TimingState =
  | { status: "loading"; pitStops: null }
  | { status: "ready"; pitStops: PitStop[] }
  | { status: "error"; pitStops: null };

interface BestLap {
  driverId: string;
  lap: number | null;
  time: string;
  millis: number;
  laps: number | null;
  averageSpeed: number | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePitStops(payload: unknown): PitStop[] | null {
  if (!isRecord(payload) || !Array.isArray(payload.pitStops)) {
    return null;
  }
  return payload.pitStops as PitStop[];
}

function computeBestLaps(results: readonly RaceResult[]): BestLap[] {
  const bestLaps: BestLap[] = [];

  for (const result of results) {
    const fastestLap = result.fastestLap;
    if (fastestLap?.time === null || fastestLap?.time === undefined) {
      continue;
    }

    const millis = parseLapTimeToMillis(fastestLap.time.time);
    if (millis === null) {
      continue;
    }

    bestLaps.push({
      driverId: result.driver.id,
      lap: fastestLap.lap,
      time: fastestLap.time.time,
      millis,
      laps: result.laps,
      averageSpeed: fastestLap.averageSpeed ?? null,
    });
  }

  return bestLaps.sort((left, right) => left.millis - right.millis);
}

function driverNames(results: readonly RaceResult[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const result of results) {
    names.set(result.driver.id, formatDriverName(result.driver));
  }
  return names;
}

export function RaceTiming({ season, round, results }: RaceTimingProps) {
  const [state, setState] = useState<TimingState>({
    status: "loading",
    pitStops: null,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/seasons/${season}/races/${round}/timing`,
          { cache: "default" },
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (!active) {
          return;
        }
        const pitStops = parsePitStops(payload);
        if (pitStops === null) {
          setState({ status: "error", pitStops: null });
          return;
        }
        setState({ status: "ready", pitStops });
      } catch {
        if (active) {
          setState({ status: "error", pitStops: null });
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [season, round]);

  const bestLaps = computeBestLaps(results);

  if (
    bestLaps.length === 0 &&
    state.pitStops !== null &&
    state.pitStops.length === 0
  ) {
    return null;
  }

  const names = driverNames(results);

  return (
    <section
      id="tempi"
      className="mt-10 scroll-mt-24"
      aria-labelledby="race-timing-title"
    >
      <SectionHeading
        id="race-timing-title"
        eyebrow="Analisi"
        title="Tempi sul giro e pit stop"
        description="Miglior giro per pilota e soste ai box · Jolpica"
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {bestLaps.length > 0 ? (
          <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
            <h3 className="font-display text-ink text-lg font-bold tracking-tight">
              Miglior giro
            </h3>
            <div
              role="region"
              aria-label="Migliori giri per pilota"
              tabIndex={0}
              className="border-line focus-visible:outline-accent mt-3 max-h-80 overflow-auto rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <table className="w-full min-w-[360px] text-left text-sm">
                <thead className="bg-surface-muted text-subtle sticky top-0 z-10 text-[10px] tracking-[0.08em] uppercase">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Pos</th>
                    <th className="px-3 py-2 font-semibold">Pilota</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Tempo
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">Giro</th>
                    <th className="px-3 py-2 text-right font-semibold">Giri</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      Media
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-line divide-y">
                  {bestLaps.map((best, index) => (
                    <tr
                      key={best.driverId}
                      className={
                        index === 0
                          ? "bg-purple-50/70 dark:bg-purple-500/10"
                          : "hover:bg-surface-muted/70 transition-colors"
                      }
                    >
                      <td className="text-ink px-3 py-2 font-semibold tabular-nums">
                        {index + 1}
                      </td>
                      <td className="text-ink px-3 py-2 font-medium whitespace-nowrap">
                        {names.get(best.driverId) ?? best.driverId}
                      </td>
                      <td className="text-ink px-3 py-2 text-right tabular-nums">
                        {best.time}
                      </td>
                      <td className="text-muted px-3 py-2 text-right tabular-nums">
                        {best.lap ?? "—"}
                      </td>
                      <td className="text-muted px-3 py-2 text-right tabular-nums">
                        {best.laps ?? "—"}
                      </td>
                      <td className="text-muted px-3 py-2 text-right tabular-nums">
                        {best.averageSpeed === null
                          ? "—"
                          : `${best.averageSpeed.toFixed(1)} km/h`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-subtle mt-1.5 px-1 text-[11px] xl:hidden">
              Scorri per vedere tutte le colonne.
            </p>
          </section>
        ) : null}

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            Pit stop
          </h3>
          {state.status === "loading" ? (
            <div className="text-muted mt-3 flex items-center gap-2 text-sm">
              <span className="border-line-strong border-t-accent inline-block size-4 animate-spin rounded-full border-2" />
              Caricamento soste…
            </div>
          ) : state.status === "error" ? (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              Impossibile caricare i pit stop.
            </p>
          ) : state.pitStops.length === 0 ? (
            <p className="border-line-strong text-muted mt-3 rounded-xl border border-dashed px-4 py-6 text-center text-sm">
              Nessun pit stop disponibile.
            </p>
          ) : (
            <>
              <div
                role="region"
                aria-label="Pit stop della gara"
                tabIndex={0}
                className="border-line focus-visible:outline-accent mt-3 max-h-80 overflow-auto rounded-xl border focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <table className="w-full min-w-[320px] text-left text-sm">
                  <thead className="bg-surface-muted text-subtle sticky top-0 z-10 text-[10px] tracking-[0.08em] uppercase">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Pilota</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Giro
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Sosta
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Durata
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {state.pitStops.map((stop, index) => (
                      <tr
                        key={`${stop.driverId}-${stop.lap}-${index}`}
                        className="hover:bg-surface-muted/70 transition-colors"
                      >
                        <td className="text-ink px-3 py-2 font-medium whitespace-nowrap">
                          {names.get(stop.driverId) ?? stop.driverId}
                        </td>
                        <td className="text-muted px-3 py-2 text-right tabular-nums">
                          {stop.lap}
                        </td>
                        <td className="text-muted px-3 py-2 text-right tabular-nums">
                          {stop.stopNumber ?? "—"}
                        </td>
                        <td className="text-ink px-3 py-2 text-right tabular-nums">
                          {stop.durationSeconds === null
                            ? "—"
                            : `${stop.durationSeconds.toFixed(1)} s`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-subtle mt-1.5 px-1 text-[11px] xl:hidden">
                Scorri per vedere tutte le colonne.
              </p>
            </>
          )}
        </section>
      </div>
    </section>
  );
}
