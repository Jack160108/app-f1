"use client";

import { useEffect, useState } from "react";

import type {
  OpenF1Driver,
  OpenF1Stint,
  RaceExtras,
} from "@/providers/openf1/types";

interface RaceExtrasProps {
  season: number;
  round: number;
}

type ExtrasState =
  | { status: "loading"; extras: null; error: null }
  | { status: "ready"; extras: RaceExtras; error: null }
  | { status: "unavailable"; extras: null; error: null }
  | { status: "error"; extras: null; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseExtras(payload: unknown): RaceExtras | null {
  if (!isRecord(payload) || !isRecord(payload.extras)) {
    return null;
  }
  return payload.extras as unknown as RaceExtras;
}

function driverLabel(
  drivers: readonly OpenF1Driver[],
  driverNumber: number,
): string {
  const driver = drivers.find(
    (candidate) => candidate.driverNumber === driverNumber,
  );
  return driver?.code ?? `#${driverNumber}`;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "—";
  }
  return `${seconds.toFixed(1)} s`;
}

function compoundClasses(compound: string | null): string {
  switch ((compound ?? "").toUpperCase()) {
    case "SOFT":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    case "MEDIUM":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "HARD":
      return "bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200";
    case "INTERMEDIATE":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "WET":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    default:
      return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";
  }
}

function groupStints(stints: readonly OpenF1Stint[]): Map<number, OpenF1Stint[]> {
  const grouped = new Map<number, OpenF1Stint[]>();
  for (const stint of stints) {
    const list = grouped.get(stint.driverNumber) ?? [];
    list.push(stint);
    grouped.set(stint.driverNumber, list);
  }
  return grouped;
}

export function RaceExtras({ season, round }: RaceExtrasProps) {
  const [state, setState] = useState<ExtrasState>({
    status: "loading",
    extras: null,
    error: null,
  });

  useEffect(() => {
    if (season < 2023) {
      return;
    }

    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/seasons/${season}/races/${round}/extras`,
          { cache: "default" },
        );
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (!active) {
          return;
        }
        const extras = parseExtras(payload);
        setState(
          extras
            ? { status: "ready", extras, error: null }
            : { status: "unavailable", extras: null, error: null },
        );
      } catch (error) {
        if (!active) {
          return;
        }
        setState({
          status: "error",
          extras: null,
          error:
            error instanceof Error
              ? error.message
              : "Errore nel caricamento dei dati aggiuntivi",
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [season, round]);

  if (season < 2023) {
    return null;
  }

  return (
    <section className="mt-10" aria-labelledby="race-extras-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="race-extras-title"
          className="text-xl font-black tracking-tight text-zinc-900 dark:text-white"
        >
          Dati aggiuntivi
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Strategia, pit stop, meteo, direzione gara e radio · OpenF1
        </p>
      </div>

      {state.status === "loading" ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-red-600" />
          Caricamento dati aggiuntivi…
        </div>
      ) : null}

      {state.status === "unavailable" ? (
        <p className="mt-4 rounded-xl border border-zinc-200 bg-white px-4 py-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          Dati aggiuntivi non disponibili per questa gara.
        </p>
      ) : null}

      {state.status === "error" ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          Impossibile caricare i dati aggiuntivi: {state.error}
        </p>
      ) : null}

      {state.status === "ready" ? (
        <ExtrasContent extras={state.extras} />
      ) : null}
    </section>
  );
}

function ExtrasContent({ extras }: { extras: RaceExtras }) {
  const stintsByDriver = groupStints(extras.stints);
  const latestWeather = extras.weather.at(-1) ?? null;
  const retirements = extras.results.filter(
    (result) => result.dnf || result.dns || result.dsq,
  );

  return (
    <div className="mt-4 grid gap-6 lg:grid-cols-2">
      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Strategia gomme
        </h3>
        <div className="mt-3 space-y-2">
          {stintsByDriver.size === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Nessun dato sulle gomme.
            </p>
          ) : (
            [...stintsByDriver.entries()].map(([driverNumber, stints]) => (
              <div
                key={driverNumber}
                className="flex flex-wrap items-center gap-2 text-sm"
              >
                <span className="w-10 font-semibold">
                  {driverLabel(extras.drivers, driverNumber)}
                </span>
                {stints.map((stint) => (
                  <span
                    key={`${driverNumber}-${stint.stintNumber}`}
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${compoundClasses(stint.compound)}`}
                    title={`Giri ${stint.lapStart}–${stint.lapEnd ?? "?"}`}
                  >
                    {stint.compound ?? "?"} ·{" "}
                    {stint.lapEnd === null
                      ? `${stint.lapStart}+`
                      : stint.lapEnd - stint.lapStart + 1}
                  </span>
                ))}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Meteo
        </h3>
        {latestWeather === null ? (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Nessun dato meteo.
          </p>
        ) : (
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Aria</dt>
              <dd className="font-semibold tabular-nums">
                {latestWeather.airTemperature === null
                  ? "—"
                  : `${latestWeather.airTemperature.toFixed(1)} °C`}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Pista</dt>
              <dd className="font-semibold tabular-nums">
                {latestWeather.trackTemperature === null
                  ? "—"
                  : `${latestWeather.trackTemperature.toFixed(1)} °C`}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Umidità</dt>
              <dd className="font-semibold tabular-nums">
                {latestWeather.humidity === null
                  ? "—"
                  : `${latestWeather.humidity}%`}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Vento</dt>
              <dd className="font-semibold tabular-nums">
                {latestWeather.windSpeed === null
                  ? "—"
                  : `${latestWeather.windSpeed.toFixed(1)} m/s`}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Pioggia</dt>
              <dd className="font-semibold">
                {latestWeather.rainfall ? "Sì" : "No"}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Pressione</dt>
              <dd className="font-semibold tabular-nums">
                {latestWeather.pressure === null
                  ? "—"
                  : `${latestWeather.pressure.toFixed(1)} hPa`}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Pit stop
        </h3>
        {extras.pitStops.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Nessun pit stop registrato.
          </p>
        ) : (
          <div className="mt-3 max-h-64 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-zinc-500 uppercase dark:text-zinc-400">
                <tr>
                  <th className="py-1 pr-3">Pilota</th>
                  <th className="py-1 pr-3">Giro</th>
                  <th className="py-1 text-right">Durata</th>
                </tr>
              </thead>
              <tbody>
                {extras.pitStops.map((stop, index) => (
                  <tr
                    key={`${stop.driverNumber}-${stop.lap}-${index}`}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="py-1.5 pr-3 font-semibold">
                      {driverLabel(extras.drivers, stop.driverNumber)}
                    </td>
                    <td className="py-1.5 pr-3 tabular-nums">{stop.lap}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatDuration(stop.duration)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Direzione gara
        </h3>
        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {extras.raceControl.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Nessun messaggio.
            </p>
          ) : (
            extras.raceControl.map((message, index) => (
              <p
                key={`${message.date}-${index}`}
                className="text-sm text-zinc-700 dark:text-zinc-300"
              >
                {message.lap !== null ? (
                  <span className="mr-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    G{message.lap}
                  </span>
                ) : null}
                {message.message}
              </p>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Team radio
        </h3>
        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {extras.teamRadio.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Nessuna radio disponibile.
            </p>
          ) : (
            extras.teamRadio.map((radio, index) => (
              <div
                key={`${radio.date}-${index}`}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="font-semibold">
                  {driverLabel(extras.drivers, radio.driverNumber)}
                </span>
                <a
                  href={radio.recordingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-red-600 hover:underline dark:text-red-400"
                >
                  Ascolta
                </a>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase dark:text-white">
          Sorpassi e ritiri
        </h3>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          {extras.overtakes.length} sorpassi registrati.
        </p>
        {retirements.length > 0 ? (
          <ul className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
            {retirements.map((result) => (
              <li key={result.driverNumber}>
                <span className="font-semibold">
                  {driverLabel(extras.drivers, result.driverNumber)}
                </span>
                {result.dsq
                  ? " · squalificato"
                  : result.dns
                    ? " · non partito"
                    : " · ritirato"}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Nessun ritiro.
          </p>
        )}
      </section>
    </div>
  );
}
