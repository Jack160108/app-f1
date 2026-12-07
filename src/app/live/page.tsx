"use client";

import Link from "next/link";
import { useEffect, useState, useMemo, useRef } from "react";

import { SectionHeading } from "@/components/ui/section-heading";
import { StatTile } from "@/components/ui/stat-tile";
import { LiveTrackMap } from "@/components/live-track-map";
import {
  liveSessionSchema,
  liveSnapshotSchema,
  raceSchema,
  type LiveSession,
  type LiveSnapshot,
  type Race,
} from "@/domain";
import { compoundClasses } from "@/lib/compounds";
import { formatCircuitLocation, formatRaceDate } from "@/lib/format";
import { getCircuitMap } from "@/lib/circuit-map";
import { useI18n } from "@/components/i18n-provider";
import type { Locale, MessageKey, Translate } from "@/lib/i18n";

interface LivePageState {
  session: LiveSession | null;
  snapshot: LiveSnapshot | null;
  lastRace: Race | null;
  nextRace: Race | null;
  loading: boolean;
  connected: boolean;
  error: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSession(value: unknown): LiveSession | null {
  const parsed = liveSessionSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function parseSnapshot(value: unknown): LiveSnapshot | null {
  const parsed = liveSnapshotSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function parseRace(value: unknown): Race | null {
  const parsed = raceSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-GB" : "it-IT";
}

function formatSessionWindow(start: string, end: string, locale: Locale): string {
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return `${start} – ${end}`;
  }
  const formatter = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${formatter.format(startDate)} – ${formatter.format(endDate)}`;
}

function formatWeatherNumber(value: number | null, suffix: string): string {
  return value === null ? "—" : `${value.toFixed(1)}${suffix}`;
}

function useLiveFeed(t: Translate): LivePageState {
  const tRef = useRef(t);
  tRef.current = t;
  const [state, setState] = useState<LivePageState>({
    session: null,
    snapshot: null,
    lastRace: null,
    nextRace: null,
    loading: true,
    connected: false,
    error: null,
  });

  useEffect(() => {
    let active = true;
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let retryCount = 0;

    const clearRetry = (): void => {
      if (retry) {
        clearTimeout(retry);
        retry = null;
      }
    };

    const scheduleRetry = (): void => {
      if (!active) {
        return;
      }
      source?.close();
      source = null;
      setState((prev) => ({
        ...prev,
        connected: false,
        error: tRef.current("live.connectionLost"),
      }));
      const delay = Math.min(30_000, 1000 * 2 ** retryCount);
      retryCount += 1;
      retry = setTimeout(() => {
        retry = null;
        void connect();
      }, delay);
    };

    const connect = async (): Promise<void> => {
      clearRetry();
      setState((prev) => ({
        ...prev,
        loading: prev.snapshot === null,
        error: null,
      }));

      try {
        const response = await fetch("/api/live", { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (!active) {
          return;
        }

        const session = parseSession(
          isRecord(payload) ? payload.session : null,
        );
        const lastRace = parseRace(isRecord(payload) ? payload.lastRace : null);
        const nextRace = parseRace(isRecord(payload) ? payload.nextRace : null);
        setState((prev) => ({
          ...prev,
          session,
          lastRace,
          nextRace,
          loading: false,
          error: null,
        }));

        if (!session?.isLive) {
          return;
        }

        source = new EventSource("/api/live/stream");

        source.addEventListener("snapshot", (event) => {
          if (!active) {
            return;
          }
          const snapshot = parseSnapshot(
            JSON.parse((event as MessageEvent<string>).data),
          );
          if (!snapshot) {
            return;
          }
          retryCount = 0;
          setState((prev) => ({
            ...prev,
            session: snapshot.session,
            snapshot,
            loading: false,
            connected: true,
            error: null,
          }));
        });

        source.onerror = () => {
          if (!active) {
            return;
          }
          scheduleRetry();
        };
      } catch (error) {
        if (!active) {
          return;
        }
        setState((prev) => ({
          ...prev,
          loading: false,
          connected: false,
          error:
            error instanceof Error
              ? error.message
              : tRef.current("live.connectionError"),
        }));
        scheduleRetry();
      }
    };

    void connect();

    return () => {
      active = false;
      clearRetry();
      source?.close();
    };
  }, []);

  return state;
}

function formatTiming(timing: LivePositionTiming): string {
  return timing?.time ?? "—";
}

type LivePositionTiming = { time: string } | null;

function formatNumber(value: number | null, suffix = ""): string {
  return value === null ? "—" : `${value}${suffix}`;
}

function statusLabel(status: LiveSession["status"], t: Translate): string {
  switch (status) {
    case "in_progress":
      return t("live.statusInProgress");
    case "completed":
      return t("live.statusCompleted");
    case "cancelled":
      return t("live.statusCancelled");
    default:
      return t("live.statusNotStarted");
  }
}

function statusClasses(status: LiveSession["status"]): string {
  switch (status) {
    case "in_progress":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "completed":
      return "bg-surface-muted text-muted";
    case "cancelled":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    default:
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
  }
}

const trackLabels: Record<string, MessageKey> = {
  allclear: "live.trackAllClear",
  clear: "live.trackAllClear",
  green: "live.trackGreen",
  yellow: "live.trackYellow",
  doubleyellow: "live.trackDoubleYellow",
  sc: "live.trackSafetyCar",
  safetycar: "live.trackSafetyCar",
  vsc: "live.trackVsc",
  vscending: "live.trackVscEnding",
  red: "live.trackRed",
  chequered: "live.trackChequered",
  blue: "live.trackBlue",
  black: "live.trackBlack",
  white: "live.trackWhite",
};

function formatTrackLabel(value: string, t: Translate): string {
  const key = value.toLowerCase().replace(/[^a-z]/g, "");
  const labelKey = trackLabels[key];
  return labelKey === undefined ? value : t(labelKey);
}

function flagClasses(flag: string): string {
  switch (flag.toLowerCase().replace(/[^a-z]/g, "")) {
    case "yellow":
    case "doubleyellow":
    case "sc":
    case "safetycar":
    case "vsc":
    case "vscending":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "red":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    case "green":
    case "allclear":
    case "clear":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "blue":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    case "black":
      return "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
    case "white":
      return "border border-line bg-white text-zinc-900 dark:bg-zinc-200 dark:text-zinc-900";
    case "chequered":
      return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200";
    default:
      return "bg-surface-muted text-muted";
  }
}

export default function LivePage() {
  const { t, locale } = useI18n();
  const { session, snapshot, lastRace, nextRace, loading, connected, error } =
    useLiveFeed(t);

  const track = useMemo(() => getCircuitMap(session?.circuitShortName ?? null), [
    session?.circuitShortName,
  ]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[50vh] w-full max-w-6xl flex-1 flex-col items-center justify-center gap-3 px-4 py-20">
        <span className="border-line-strong border-t-accent inline-block size-7 animate-spin rounded-full border-2" />
        <p role="status" className="text-muted text-sm">
          {t("live.loading")}
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
          {t("live.eyebrow")}
        </p>
        <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
          {t("live.noSessionTitle")}
        </h1>
        <p className="text-muted mt-3 max-w-2xl text-sm">
          {t("live.noSessionDescription")}
        </p>
        {error ? (
          <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {error}
          </p>
        ) : null}
        <RaceReferences lastRace={lastRace} nextRace={nextRace} locale={locale} t={t} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("live.goToCalendarYear", { season: new Date().getFullYear() })}
          </Link>
        </div>
      </div>
    );
  }

  const positions = snapshot?.positions ?? [];
  const messages = snapshot?.messages ?? [];
  const flags = snapshot?.flags ?? [];
  const weather = snapshot?.weather ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
              {t("live.eyebrow")}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses(session.status)}`}
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${
                  connected ? "animate-pulse bg-emerald-500" : "bg-line-strong"
                }`}
              />
              {statusLabel(session.status, t)}
            </span>
          </div>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {session.meetingName}
          </h1>
          <p className="text-muted mt-1 text-sm">
            {session.sessionName} · {session.sessionType} · {session.year}
          </p>
          <p className="text-subtle mt-0.5 text-xs tabular-nums">
            {formatSessionWindow(session.dateStart, session.dateEnd, locale)}
          </p>
        </div>

        <div className="border-line bg-surface flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-sm sm:flex-col sm:items-end sm:gap-1">
          {snapshot ? (
            <>
              <span className="text-ink inline-flex items-center gap-2 font-semibold">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    connected ? "bg-emerald-500" : "bg-line-strong"
                  }`}
                />
                {connected ? t("live.connected") : t("live.waitingUpdates")}
              </span>
              <p className="text-subtle text-xs tabular-nums">
                {t("live.lastUpdate")}{" "}
                <time dateTime={snapshot.lastUpdate}>
                  {new Date(snapshot.lastUpdate).toLocaleTimeString(intlLocale(locale))}
                </time>
              </p>
            </>
          ) : (
            <p className="text-muted">{t("live.sessionNotRunning")}</p>
          )}
        </div>
      </div>

      {error ? (
        <p
          role="status"
          className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          {error}
        </p>
      ) : null}

      {!snapshot ? (
        <div className="border-line bg-surface text-muted mt-8 rounded-2xl border p-6 text-sm shadow-sm">
          <p>{t("live.inactiveDescription")}</p>
          <RaceReferences lastRace={lastRace} nextRace={nextRace} locale={locale} t={t} />
          <Link
            href={`/seasons/${session.year}`}
            className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent mt-4 inline-block rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("live.goToCalendarYear", { season: session.year })}
          </Link>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label={t("live.statLap")}
              value={`${formatNumber(snapshot.currentLap)} / ${formatNumber(snapshot.totalLaps)}`}
            />
            <StatTile label={t("live.statRemaining")} value={snapshot.remaining ?? "—"} />
            <StatTile
              label={t("live.statTrack")}
              value={formatTrackLabel(snapshot.trackStatus?.message ?? "—", t)}
            />
            <StatTile
              label={t("live.statAir")}
              value={formatWeatherNumber(weather?.airTemperature ?? null, " °C")}
            />
            {weather ? (
              <>
                <StatTile
                  label={t("live.statTrackTemp")}
                  value={formatWeatherNumber(weather.trackTemperature, " °C")}
                />
                <StatTile
                  label={t("live.statHumidity")}
                  value={formatWeatherNumber(weather.humidity, "%")}
                />
                <StatTile
                  label={t("live.statWind")}
                  value={
                    weather.windSpeed === null
                      ? "—"
                      : `${weather.windSpeed.toFixed(1)} m/s${
                          weather.windDirection === null
                            ? ""
                            : ` · ${weather.windDirection}°`
                        }`
                  }
                  valueClassName="text-base"
                />
                <StatTile
                  label={t("live.statRain")}
                  value={
                    weather.rainfall === null
                      ? "—"
                      : weather.rainfall
                      ? t("live.rainYes")
                      : t("live.rainNo")
                  }
                />
              </>
            ) : null}
          </dl>

          <section className="mt-8" aria-labelledby="track-map-title">
            <SectionHeading
              id="track-map-title"
              eyebrow={t("live.mapEyebrow")}
              title={t("live.mapTitle")}
              description={t("live.mapDescription")}
            />
            <LiveTrackMap track={track} positions={positions} connected={connected} />
          </section>

          {snapshot.topThree.length > 0 ? (
            <section className="mt-8" aria-labelledby="top-three-title">
              <SectionHeading
                id="top-three-title"
                eyebrow={t("live.topThreeEyebrow")}
                title={t("live.topThreeTitle")}
              />
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {snapshot.topThree.map((entry) => (
                  <div
                    key={entry.position}
                    className="border-line bg-surface rounded-2xl border px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-ink inline-flex items-center gap-2 text-sm font-bold tracking-tight">
                        <span
                          className={`inline-flex min-w-7 justify-center rounded-md px-1.5 py-0.5 ${
                            entry.position <= 3
                              ? "bg-accent-soft text-accent"
                              : "bg-surface-muted text-ink"
                          }`}
                        >
                          P{entry.position}
                        </span>
                        {entry.overallFastest ? (
                          <span className="rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            FL
                          </span>
                        ) : null}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-2 w-6 rounded-full"
                        style={{
                          backgroundColor: entry.teamColour
                            ? `#${entry.teamColour}`
                            : "#71717a",
                        }}
                      />
                    </div>
                    <p className="text-ink mt-2 font-semibold">{entry.name}</p>
                    <p className="text-muted text-xs">{entry.team ?? "—"}</p>
                    <p className="font-display text-ink mt-1 text-sm font-semibold tabular-nums">
                      {entry.diffToLeader ?? entry.lapTime ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section className="mt-8" aria-labelledby="live-standings-title">
            <SectionHeading
              id="live-standings-title"
              eyebrow={t("live.standingsEyebrow")}
              title={t("live.standingsTitle")}
              description={t("live.standingsDescription")}
              action={
                <span className="border-line bg-surface-muted text-muted rounded-full border px-2.5 py-1 text-[11px] font-semibold">
                  {t("live.driversCount", { count: positions.length })}
                </span>
              }
            />
            {positions.length === 0 ? (
              <p className="border-line-strong text-muted mt-3 rounded-2xl border border-dashed px-6 py-10 text-center text-sm">
                {t("live.noPositions")}
              </p>
            ) : (
              <div>
                <div
                  className="border-line bg-surface focus-visible:outline-accent mt-3 overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                  tabIndex={0}
                  role="region"
                  aria-label={t("live.standingsTitle")}
                >
                  <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                    <caption className="sr-only">{t("live.standingsTitle")}</caption>
                    <thead className="border-line bg-surface-muted text-subtle border-b text-[10px] tracking-[0.08em] uppercase">
                      <tr>
                        <th className="w-14 px-3 py-2.5 text-center font-semibold">
                          {t("table.position")}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">{t("table.driver")}</th>
                        <th className="px-3 py-2.5 font-semibold">{t("table.team")}</th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          {t("table.grid")}
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          {t("table.laps")}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">{t("live.colGap")}</th>
                        <th className="px-3 py-2.5 font-semibold">
                          {t("live.colInterval")}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">
                          {t("live.colLastLap")}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">
                          {t("live.colBestLap")}
                        </th>
                        <th className="px-3 py-2.5 font-semibold">{t("live.colTyre")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-line divide-y">
                      {positions.map((position) => (
                        <tr
                          key={position.driverNumber}
                          className="hover:bg-surface-muted/70 transition-colors"
                        >
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`font-display inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-sm font-bold tabular-nums ${
                                position.position <= 3
                                  ? "bg-accent-soft text-accent"
                                  : "bg-surface-muted text-ink"
                              }`}
                            >
                              {position.position}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className="h-5 w-1 rounded-full"
                                style={{
                                  backgroundColor: position.teamColour
                                    ? `#${position.teamColour}`
                                    : "#71717a",
                                }}
                              />
                              <span className="text-ink font-semibold">
                                {position.code ?? position.driverNumber}
                              </span>
                              <span className="text-muted hidden sm:inline">
                                {position.name}
                              </span>
                              {position.inPit ? (
                                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 uppercase dark:bg-amber-950 dark:text-amber-300">
                                  Pit
                                </span>
                              ) : null}
                              {position.retired ? (
                                <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-red-800 uppercase dark:bg-red-950 dark:text-red-300">
                                  Rit
                                </span>
                              ) : null}
                              {position.stopped ? (
                                <span className="bg-surface-muted text-muted rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase">
                                  Stop
                                </span>
                              ) : null}
                              {position.overallFastest ? (
                                <span className="rounded-full bg-purple-600 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                                  FL
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="text-muted px-3 py-2.5 whitespace-nowrap">
                            {position.team ?? "—"}
                          </td>
                          <td className="text-muted px-3 py-2.5 text-right tabular-nums">
                            {formatNumber(position.gridPosition)}
                          </td>
                          <td className="text-muted px-3 py-2.5 text-right tabular-nums">
                            {formatNumber(position.laps)}
                          </td>
                          <td className="text-muted px-3 py-2.5 tabular-nums">
                            {position.gapToLeader ?? "—"}
                          </td>
                          <td className="text-muted px-3 py-2.5 tabular-nums">
                            {position.interval ?? "—"}
                          </td>
                          <td className="text-muted px-3 py-2.5 tabular-nums">
                            {formatTiming(position.lastLap)}
                          </td>
                          <td className="text-muted px-3 py-2.5 tabular-nums">
                            {formatTiming(position.bestLap)}
                          </td>
                          <td className="px-3 py-2.5">
                            {position.tyre !== null ? (
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${compoundClasses(position.tyre)}`}
                                >
                                  {position.tyre}
                                </span>
                                {position.tyreAge !== null ? (
                                  <span className="text-subtle text-[10px] tabular-nums">
                                    {position.tyreAge} giri
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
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
            )}
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="race-control-title">
              <SectionHeading
                id="race-control-title"
                eyebrow={t("live.raceControlEyebrow")}
                title={t("live.raceControlTitle")}
              />
              <div className="border-line bg-surface mt-3 max-h-80 space-y-3 overflow-y-auto rounded-2xl border p-4 shadow-sm">
                {messages.length === 0 ? (
                  <p className="text-muted text-sm">{t("live.noMessages")}</p>
                ) : (
                  messages.map((message, index) => (
                    <div
                      key={`${message.utc ?? "message"}-${index}`}
                      className="border-line text-ink border-b pb-3 text-sm last:border-0 last:pb-0"
                    >
                      <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
                        {message.lap !== null ? (
                          <span className="font-mono tabular-nums">
                            {t("live.lapShort", { lap: message.lap })}
                          </span>
                        ) : null}
                        {message.category !== null ? (
                          <span className="bg-surface-muted rounded-full px-1.5 py-0.5 font-semibold uppercase">
                            {message.category}
                          </span>
                        ) : null}
                        {message.flag !== null ? (
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-semibold uppercase ${flagClasses(message.flag)}`}
                          >
                            {message.flag}
                          </span>
                        ) : null}
                        {message.scope !== null ? (
                          <span>{message.scope}</span>
                        ) : null}
                        {message.sector !== null ? (
                          <span>S{message.sector}</span>
                        ) : null}
                        {message.status !== null ? (
                          <span>{message.status}</span>
                        ) : null}
                      </p>
                      <p className="mt-1">{message.message}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section aria-labelledby="flags-title">
              <SectionHeading
                id="flags-title"
                eyebrow={t("live.flagsEyebrow")}
                title={t("live.flagsTitle")}
              />
              <div className="border-line bg-surface mt-3 flex min-h-24 flex-wrap content-start gap-2 rounded-2xl border p-4 shadow-sm">
                {flags.length === 0 ? (
                  <p className="text-muted text-sm">{t("live.noFlags")}</p>
                ) : (
                  flags.map((flag) => (
                    <span
                      key={flag}
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${flagClasses(flag)}`}
                    >
                      {formatTrackLabel(flag, t)}
                    </span>
                  ))
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function RaceReferences({
  lastRace,
  nextRace,
  locale,
  t,
}: {
  lastRace: Race | null;
  nextRace: Race | null;
  locale: Locale;
  t: Translate;
}) {
  if (lastRace === null && nextRace === null) {
    return null;
  }

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {lastRace !== null ? (
        <RaceReferenceCard label={t("live.lastRace")} race={lastRace} locale={locale} />
      ) : null}
      {nextRace !== null ? (
        <RaceReferenceCard label={t("live.nextEvent")} race={nextRace} locale={locale} />
      ) : null}
    </div>
  );
}

function RaceReferenceCard({
  label,
  race,
  locale,
}: {
  label: string;
  race: Race;
  locale: Locale;
}) {
  return (
    <Link
      href={`/seasons/${race.season}/races/${race.round}`}
      className="group border-line bg-surface hover:border-accent hover:bg-surface-muted focus-visible:outline-accent rounded-2xl border px-4 py-3 shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <p className="text-subtle text-[10px] font-semibold tracking-[0.14em] uppercase">
        {label}
      </p>
      <p className="text-ink group-hover:text-accent mt-1 font-semibold">
        {race.name}
      </p>
      <p className="text-muted text-xs">
        {formatRaceDate(race.date, locale)} · {race.circuit.name} ·{" "}
        {formatCircuitLocation(race.circuit, locale)}
      </p>
    </Link>
  );
}
