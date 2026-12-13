"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import type {
  OpenF1Driver,
  OpenF1SessionResult,
  OpenF1Stint,
  RaceExtras,
} from "@/providers/openf1/types";
import { compoundClasses } from "@/lib/compounds";
import { formatCountry } from "@/lib/format";
import type { Locale, MessageKey, Translate } from "@/lib/i18n";

import { SectionHeading } from "./ui/section-heading";
import { useI18n } from "./i18n-provider";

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

function driverByNumber(
  drivers: readonly OpenF1Driver[],
  driverNumber: number,
): OpenF1Driver | null {
  return (
    drivers.find((candidate) => candidate.driverNumber === driverNumber) ?? null
  );
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "—";
  }
  return `${seconds.toFixed(1)} s`;
}

const sessionTypeKeys: Record<string, MessageKey> = {
  race: "session.race",
  qualifying: "session.qualifying",
  practice: "session.practice",
  "practice 1": "session.firstPractice",
  "practice 2": "session.secondPractice",
  "practice 3": "session.thirdPractice",
  "first practice": "session.firstPractice",
  "second practice": "session.secondPractice",
  "third practice": "session.thirdPractice",
  sprint: "session.sprint",
  "sprint shootout": "session.sprintShootout",
  "sprint qualifying": "session.sprintQualifying",
};

function formatSessionType(type: string, t: Translate): string {
  const key = sessionTypeKeys[type.trim().toLowerCase()];
  return key === undefined ? type : t(key);
}

function formatSessionTitle(
  name: string,
  type: string,
  t: Translate,
): string {
  const localizedName = formatSessionType(name, t);
  const sessionType = type.trim();
  if (!sessionType) {
    return localizedName;
  }
  const localizedType = formatSessionType(sessionType, t);
  const normalizedName = localizedName.toLowerCase();
  const normalizedType = localizedType.toLowerCase();
  if (
    normalizedName === normalizedType ||
    normalizedName.startsWith(`${normalizedType} `)
  ) {
    return localizedName;
  }
  return `${localizedName} · ${localizedType}`;
}

function formatLocation(...values: Array<string | null>): string {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const value of values) {
    const trimmed = value?.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    parts.push(trimmed);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function formatLapTime(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return "—";
  }
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds - minutes * 60;
  if (minutes === 0) {
    return remainder.toFixed(3);
  }
  return `${minutes}:${remainder.toFixed(3).padStart(6, "0")}`;
}

function formatRaceDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) {
    return "—";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds - hours * 3600) / 60);
  const remainder = seconds - hours * 3600 - minutes * 60;
  const body = `${minutes}:${remainder.toFixed(3).padStart(6, "0")}`;
  return hours > 0 ? `${hours}:${body.padStart(9, "0")}` : body;
}

function formatGap(value: number | string | null): string {
  if (value === null || value === "") {
    return "—";
  }
  if (typeof value === "number") {
    return `+${value.toFixed(3)} s`;
  }
  return value;
}

function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-GB" : "it-IT";
}

function formatDateTime(value: string | null, locale: Locale): string {
  if (value === null) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(intlLocale(locale), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTime(value: string, locale: Locale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function groupStints(
  stints: readonly OpenF1Stint[],
): Map<number, OpenF1Stint[]> {
  const grouped = new Map<number, OpenF1Stint[]>();
  for (const stint of stints) {
    const list = grouped.get(stint.driverNumber) ?? [];
    list.push(stint);
    grouped.set(stint.driverNumber, list);
  }
  return grouped;
}

interface DriverPace {
  driverNumber: number;
  best: number;
  average: number;
  laps: number;
  topSpeed: number | null;
}

function computePace(extras: RaceExtras): DriverPace[] {
  const byDriver = new Map<
    number,
    { best: number; total: number; laps: number; topSpeed: number | null }
  >();

  for (const lap of extras.laps) {
    if (lap.lapDuration === null) {
      continue;
    }
    const existing = byDriver.get(lap.driverNumber);
    const topSpeed =
      lap.speedTrap === null
        ? null
        : Math.max(lap.speedTrap, existing?.topSpeed ?? 0);
    if (existing === undefined) {
      byDriver.set(lap.driverNumber, {
        best: lap.lapDuration,
        total: lap.lapDuration,
        laps: 1,
        topSpeed,
      });
      continue;
    }
    existing.best = Math.min(existing.best, lap.lapDuration);
    existing.total += lap.lapDuration;
    existing.laps += 1;
    existing.topSpeed = topSpeed;
  }

  return [...byDriver.entries()]
    .map(([driverNumber, value]) => ({
      driverNumber,
      best: value.best,
      average: value.total / value.laps,
      laps: value.laps,
      topSpeed: value.topSpeed,
    }))
    .sort((left, right) => left.best - right.best);
}

interface PositionEvolution {
  driverNumber: number;
  first: number;
  last: number;
  changes: number;
}

function computePositionEvolution(extras: RaceExtras): PositionEvolution[] {
  const byDriver = new Map<number, number[]>();
  for (const sample of extras.positions) {
    const list = byDriver.get(sample.driverNumber) ?? [];
    list.push(sample.position);
    byDriver.set(sample.driverNumber, list);
  }

  return [...byDriver.entries()]
    .map(([driverNumber, positions]) => {
      let changes = 0;
      for (let index = 1; index < positions.length; index += 1) {
        if (positions[index] !== positions[index - 1]) {
          changes += 1;
        }
      }
      return {
        driverNumber,
        first: positions[0] ?? 0,
        last: positions.at(-1) ?? 0,
        changes,
      };
    })
    .sort((left, right) => left.last - right.last);
}

function resultStatus(result: OpenF1SessionResult, t: Translate): string {
  if (result.dsq) {
    return t("extras.statusDisqualified");
  }
  if (result.dns) {
    return t("extras.statusNotStarted");
  }
  if (result.dnf) {
    return t("extras.statusRetired");
  }
  return t("extras.statusClassified");
}

export function RaceExtras({ season, round }: RaceExtrasProps) {
  const { t, locale } = useI18n();
  const [state, setState] = useState<ExtrasState>({
    status: "loading",
    extras: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (season < 2023) {
      return;
    }

    let active = true;

    async function load() {
      setState({ status: "loading", extras: null, error: null });
      try {
        const response = await fetch(
          `/api/seasons/${season}/races/${round}/extras`,
          { cache: "default" },
        );
        if (!response.ok) {
          let message = `HTTP ${response.status}`;
          try {
            const body: unknown = await response.json();
            if (isRecord(body) && isRecord(body.error)) {
              if (body.error.code === "upstream_auth_required") {
                message = t("extras.authRequired");
              } else if (typeof body.error.message === "string") {
                message = body.error.message;
              }
            }
          } catch {
            // Keep the status-based fallback when the body is not JSON.
          }
          throw new Error(message);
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
              : t("extras.errorFallback"),
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [season, round, attempt, t]);

  if (season < 2023) {
    return null;
  }

  return (
    <section
      id="dati"
      className="mt-10 scroll-mt-24"
      aria-labelledby="race-extras-title"
    >
      <SectionHeading
        id="race-extras-title"
        eyebrow={t("extras.eyebrow")}
        title={t("extras.title")}
        description={t("extras.description")}
      />

      {state.status === "loading" ? (
        <div className="border-line bg-surface text-muted mt-4 flex items-center gap-3 rounded-2xl border px-4 py-6 text-sm shadow-sm">
          <span className="border-line-strong border-t-accent inline-block size-5 animate-spin rounded-full border-2" />
          {t("extras.loading")}
        </div>
      ) : null}

      {state.status === "unavailable" ? (
        <p className="border-line bg-surface text-muted mt-4 rounded-2xl border px-4 py-6 text-sm shadow-sm">
          {t("extras.unavailable")}
        </p>
      ) : null}

      {state.status === "error" ? (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          <p>{t("extras.error", { message: state.error })}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-3 inline-flex rounded-full border border-amber-400 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:border-amber-800 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : null}

      {state.status === "ready" ? (
        <ExtrasContent extras={state.extras} locale={locale} t={t} />
      ) : null}
    </section>
  );
}

function ExtrasContent({
  extras,
  locale,
  t,
}: {
  extras: RaceExtras;
  locale: Locale;
  t: Translate;
}) {
  const stintsByDriver = groupStints(extras.stints);
  const latestWeather = extras.weather.at(-1) ?? null;
  const weatherTimeline = extras.weather.slice(-6);
  const retirements = extras.results.filter(
    (result) => result.dnf || result.dns || result.dsq,
  );
  const pace = computePace(extras);
  const positionEvolution = computePositionEvolution(extras);
  const latestInterval = new Map<number, number | string | null>();
  for (const interval of extras.intervals) {
    latestInterval.set(interval.driverNumber, interval.interval);
  }

  return (
    <div className="mt-4 space-y-6">
      <div className="border-line bg-surface rounded-2xl border px-4 py-3 text-sm shadow-sm">
        <p className="text-ink font-semibold">
          {formatSessionTitle(extras.session.name, extras.session.type, t)}
        </p>
        <p className="text-muted mt-0.5 text-xs">
          {formatLocation(
            extras.session.circuit,
            extras.session.location,
            formatCountry(extras.session.country, locale),
          )}{" "}
          · {formatDateTime(extras.session.dateStart, locale)} –{" "}
          {formatDateTime(extras.session.dateEnd, locale)}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.strategy")}
          </h3>
          <div tabIndex={0} className="mt-3 max-h-64 space-y-2 overflow-y-auto">
            {stintsByDriver.size === 0 ? (
              <p className="text-muted text-sm">{t("extras.noTyre")}</p>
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
                      title={t("extras.stintTitle", {
                        stint: stint.stintNumber,
                        start: stint.lapStart,
                        end: stint.lapEnd ?? "?",
                        age: stint.tyreAgeAtStart ?? "?",
                      })}
                    >
                      {stint.compound ?? "?"} ·{" "}
                      {stint.lapEnd === null
                        ? t("extras.stintOpenEnd", {
                            stint: stint.stintNumber,
                            start: stint.lapStart,
                            age: stint.tyreAgeAtStart ?? "?",
                          })
                        : t("extras.stintTitle", {
                            stint: stint.stintNumber,
                            start: stint.lapStart,
                            end: stint.lapEnd,
                            age: stint.tyreAgeAtStart ?? "?",
                          })}
                      {stint.tyreAgeAtStart !== null && stint.tyreAgeAtStart > 0
                        ? t("extras.stintAge", { age: stint.tyreAgeAtStart })
                        : ""}
                    </span>
                  ))}
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.weather")}
          </h3>
          {latestWeather === null ? (
            <p className="text-muted mt-3 text-sm">{t("extras.noWeather")}</p>
          ) : (
            <>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted">{t("extras.air")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {latestWeather.airTemperature === null
                      ? "—"
                      : `${latestWeather.airTemperature.toFixed(1)} °C`}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("extras.track")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {latestWeather.trackTemperature === null
                      ? "—"
                      : `${latestWeather.trackTemperature.toFixed(1)} °C`}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("extras.humidity")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {latestWeather.humidity === null
                      ? "—"
                      : `${latestWeather.humidity}%`}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("extras.wind")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {latestWeather.windSpeed === null
                      ? "—"
                      : `${latestWeather.windSpeed.toFixed(1)} m/s`}
                    {latestWeather.windDirection === null
                      ? ""
                      : ` · ${latestWeather.windDirection}°`}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("extras.rain")}</dt>
                  <dd className="font-semibold">
                    {latestWeather.rainfall
                      ? t("extras.rainYes")
                      : t("extras.rainNo")}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">{t("extras.pressure")}</dt>
                  <dd className="font-semibold tabular-nums">
                    {latestWeather.pressure === null
                      ? "—"
                      : `${latestWeather.pressure.toFixed(1)} hPa`}
                  </dd>
                </div>
              </dl>
              {weatherTimeline.length > 1 ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[280px] text-left text-xs">
                    <thead className="text-subtle text-[10px] tracking-[0.08em] uppercase">
                      <tr>
                        <th className="py-1 pr-2">{t("extras.time")}</th>
                        <th className="py-1 pr-2 text-right">{t("extras.air")}</th>
                        <th className="py-1 pr-2 text-right">{t("extras.track")}</th>
                        <th className="py-1 text-right">{t("extras.rain")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weatherTimeline.map((sample, index) => (
                        <tr
                          key={`${sample.date}-${index}`}
                          className="border-line border-t"
                        >
                          <td className="py-1 pr-2 tabular-nums">
                            {formatTime(sample.date, locale)}
                          </td>
                          <td className="py-1 pr-2 text-right tabular-nums">
                            {sample.airTemperature === null
                              ? "—"
                              : `${sample.airTemperature.toFixed(1)}°`}
                          </td>
                          <td className="py-1 pr-2 text-right tabular-nums">
                            {sample.trackTemperature === null
                              ? "—"
                              : `${sample.trackTemperature.toFixed(1)}°`}
                          </td>
                          <td className="py-1 text-right">
                            {sample.rainfall
                              ? t("extras.rainYes")
                              : t("extras.rainNo")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </>
          )}
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.pitStops")}
          </h3>
          {extras.pitStops.length === 0 ? (
            <p className="text-muted mt-3 text-sm">{t("extras.noPitStops")}</p>
          ) : (
            <div tabIndex={0} className="mt-3 max-h-64 overflow-auto">
              <table className="w-full min-w-[320px] text-left text-sm">
                <thead className="text-subtle text-[10px] tracking-[0.08em] uppercase">
                  <tr>
                    <th className="py-1 pr-3">{t("extras.lap")}</th>
                    <th className="py-1 pr-3 text-right">{t("extras.lane")}</th>
                    <th className="py-1 pr-3 text-right">{t("extras.stop")}</th>
                    <th className="py-1 pr-3 text-right">{t("extras.lane")}</th>
                    <th className="py-1 text-right">{t("extras.time")}</th>
                  </tr>
                </thead>
                <tbody>
                  {extras.pitStops.map((stop, index) => (
                    <tr
                      key={`${stop.driverNumber}-${stop.lap}-${index}`}
                      className="border-line border-t"
                    >
                      <td className="py-1.5 pr-3 font-semibold">
                        {driverLabel(extras.drivers, stop.driverNumber)}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {stop.lap}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {formatDuration(stop.duration)}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {formatDuration(stop.laneDuration)}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">
                        {formatTime(stop.date, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.raceControl")}
          </h3>
          <div tabIndex={0} className="mt-3 max-h-64 space-y-2 overflow-y-auto">
            {extras.raceControl.length === 0 ? (
              <p className="text-muted text-sm">{t("extras.noMessages")}</p>
            ) : (
              extras.raceControl.map((message, index) => (
                <div
                  key={`${message.date}-${index}`}
                  className="text-muted text-sm"
                >
                  <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
                    {message.lap !== null ? (
                      <span className="font-mono">{t("live.lapShort", { lap: message.lap })}</span>
                    ) : null}
                    <span className="bg-surface-muted text-muted rounded px-1.5 py-0.5 font-semibold uppercase">
                      {message.category}
                    </span>
                    {message.flag !== null ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        {message.flag}
                      </span>
                    ) : null}
                    {message.scope !== null ? (
                      <span>{message.scope}</span>
                    ) : null}
                    {message.driverNumber !== null ? (
                      <span>
                        {driverLabel(extras.drivers, message.driverNumber)}
                      </span>
                    ) : null}
                    <span className="tabular-nums">
                      {formatTime(message.date, locale)}
                    </span>
                  </p>
                  <p className="mt-0.5">{message.message}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.teamRadio")}
          </h3>
          <div tabIndex={0} className="mt-3 max-h-64 space-y-2 overflow-y-auto">
            {extras.teamRadio.length === 0 ? (
              <p className="text-muted text-sm">{t("extras.noRadio")}</p>
            ) : (
              extras.teamRadio.map((radio, index) => (
                <div
                  key={`${radio.date}-${index}`}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <span className="font-semibold">
                      {driverLabel(extras.drivers, radio.driverNumber)}
                    </span>
                    <span className="text-muted ml-2 text-xs tabular-nums">
                      {formatTime(radio.date, locale)}
                    </span>
                  </div>
                  <a
                    href={radio.recordingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-red-600 hover:underline dark:text-red-400"
                  >
                    {t("extras.listen")}
                  </a>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.overtakesTitle")}
          </h3>
          <p className="text-muted mt-3 text-sm">
            {t("extras.overtakesCount", { count: extras.overtakes.length })}
          </p>
          {extras.overtakes.length > 0 ? (
            <ul tabIndex={0} className="text-muted mt-2 max-h-40 space-y-1 overflow-y-auto text-sm">
              {extras.overtakes.map((overtake, index) => (
                <li key={`${overtake.date}-${index}`}>
                  <span className="font-semibold">
                    {driverLabel(
                      extras.drivers,
                      overtake.overtakingDriverNumber,
                    )}
                  </span>{" "}
                  {t("extras.overtakeLine", {
                    from: driverLabel(
                      extras.drivers,
                      overtake.overtakingDriverNumber,
                    ),
                    to: driverLabel(
                      extras.drivers,
                      overtake.overtakenDriverNumber,
                    ),
                    position: overtake.position,
                    time: formatTime(overtake.date, locale),
                  })}
                </li>
              ))}
            </ul>
          ) : null}
          {retirements.length > 0 ? (
            <ul className="text-muted mt-2 space-y-1 text-sm">
              {retirements.map((result) => (
                <li key={result.driverNumber}>
                  <span className="font-semibold">
                    {driverLabel(extras.drivers, result.driverNumber)}
                  </span>
                  {result.dsq
                    ? t("extras.disqualifiedLower")
                    : result.dns
                    ? t("extras.notStartedLower")
                    : t("extras.retiredLower")}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-2 text-sm">{t("extras.noRetirements")}</p>
          )}
        </section>
      </div>

      {extras.results.length > 0 ? (
        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.sessionResults")}
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="text-subtle text-[10px] tracking-[0.08em] uppercase">
                <tr>
                  <th className="py-1 pr-3">{t("table.position")}</th>
                  <th className="py-1 pr-3">{t("table.driver")}</th>
                  <th className="py-1 pr-3">{t("table.team")}</th>
                  <th className="py-1 pr-3 text-right">{t("table.laps")}</th>
                  <th className="py-1 pr-3 text-right">{t("table.points")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colBestLap")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colAverage")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colTopSpeed")}</th>
                  <th className="py-1">{t("table.status")}</th>
                </tr>
              </thead>
              <tbody>
                {extras.results.map((result) => {
                  const driver = driverByNumber(
                    extras.drivers,
                    result.driverNumber,
                  );
                  return (
                    <tr
                      key={result.driverNumber}
                      className="border-line border-t"
                    >
                      <td className="py-1.5 pr-3 font-semibold tabular-nums">
                        {result.position ?? "—"}
                      </td>
                      <td className="py-1.5 pr-3">
                        <div className="flex items-center gap-2">
                          {driver?.headshotUrl !== null &&
                          driver?.headshotUrl !== undefined ? (
                            <Image
                              src={driver.headshotUrl}
                              alt=""
                              width={24}
                              height={24}
                              unoptimized
                              className="h-6 w-6 rounded-full object-cover"
                            />
                          ) : null}
                          <span className="font-semibold">
                            {driver?.name ??
                              driverLabel(extras.drivers, result.driverNumber)}
                          </span>
                          {driver?.countryCode !== null &&
                          driver?.countryCode !== undefined ? (
                            <span className="text-muted text-xs">
                              {driver.countryCode}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="text-muted py-1.5 pr-3">
                        {driver?.team ?? "—"}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {result.laps ?? "—"}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {result.points ?? "—"}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {formatRaceDuration(result.duration)}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {formatGap(result.gapToLeader)}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums">
                        {formatGap(
                          latestInterval.get(result.driverNumber) ?? null,
                        )}
                      </td>
                      <td className="py-1.5">{resultStatus(result, t)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {pace.length > 0 ? (
        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.pace")}
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-subtle text-[10px] tracking-[0.08em] uppercase">
                <tr>
                  <th className="py-1 pr-3">{t("table.position")}</th>
                  <th className="py-1 pr-3">{t("table.driver")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colBestLap")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colAverage")}</th>
                  <th className="py-1 pr-3 text-right">{t("common.laps")}</th>
                  <th className="py-1 text-right">{t("extras.colTopSpeed")}</th>
                </tr>
              </thead>
              <tbody>
                {pace.map((entry, index) => (
                  <tr
                    key={entry.driverNumber}
                    className={
                      index === 0
                        ? "border-line border-t bg-purple-50/70 dark:bg-purple-500/10"
                        : "border-line border-t"
                    }
                  >
                    <td className="py-1.5 pr-3 font-semibold tabular-nums">
                      {index + 1}
                    </td>
                    <td className="py-1.5 pr-3 font-medium">
                      {driverLabel(extras.drivers, entry.driverNumber)}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      {formatLapTime(entry.best)}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      {formatLapTime(entry.average)}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      {entry.laps}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {entry.topSpeed === null
                        ? "—"
                        : `${Math.round(entry.topSpeed)} km/h`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {positionEvolution.length > 0 ? (
        <section className="border-line bg-surface rounded-2xl border p-4 shadow-sm">
          <h3 className="font-display text-ink text-lg font-bold tracking-tight">
            {t("extras.positionEvolution")}
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="text-subtle text-[10px] tracking-[0.08em] uppercase">
                <tr>
                  <th className="py-1 pr-3">{t("table.driver")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colInitial")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colFinal")}</th>
                  <th className="py-1 pr-3 text-right">{t("extras.colChanges")}</th>
                </tr>
              </thead>
              <tbody>
                {positionEvolution.map((entry) => (
                  <tr key={entry.driverNumber} className="border-line border-t">
                    <td className="py-1.5 pr-3 font-medium">
                      {driverLabel(extras.drivers, entry.driverNumber)}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      P{entry.first}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      P{entry.last}
                    </td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">
                      {entry.changes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
