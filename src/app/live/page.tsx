"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";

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

function formatSessionWindow(start: string, end: string): string {
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return `${start} – ${end}`;
  }
  const formatter = new Intl.DateTimeFormat("it-IT", {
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

function useLiveFeed(): LivePageState {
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
        error: "Connessione persa. Riconnessione in corso…",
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
              : "Errore di connessione al live",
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

function statusLabel(status: LiveSession["status"]): string {
  switch (status) {
    case "in_progress":
      return "In corso";
    case "completed":
      return "Conclusa";
    case "cancelled":
      return "Annullata";
    default:
      return "Non iniziata";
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

const trackLabels: Record<string, string> = {
  allclear: "Pista libera",
  clear: "Pista libera",
  green: "Bandiera verde",
  yellow: "Bandiera gialla",
  doubleyellow: "Doppia bandiera gialla",
  sc: "Safety Car",
  safetycar: "Safety Car",
  vsc: "Virtual Safety Car",
  vscending: "VSC in chiusura",
  red: "Bandiera rossa",
  chequered: "Bandiera a scacchi",
  blue: "Bandiera blu",
  black: "Bandiera nera",
  white: "Bandiera bianca",
};

function formatTrackLabel(value: string): string {
  const key = value.toLowerCase().replace(/[^a-z]/g, "");
  return trackLabels[key] ?? value;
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
  const { session, snapshot, lastRace, nextRace, loading, connected, error } =
    useLiveFeed();

  const track = useMemo(() => getCircuitMap(session?.circuitShortName ?? null), [
    session?.circuitShortName,
  ]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[50vh] w-full max-w-6xl flex-1 flex-col items-center justify-center gap-3 px-4 py-20">
        <span className="border-line-strong border-t-accent inline-block size-7 animate-spin rounded-full border-2" />
        <p role="status" className="text-muted text-sm">
          Caricamento del live…
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
          Live
        </p>
        <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
          Nessuna sessione live
        </h1>
        <p className="text-muted mt-3 max-w-2xl text-sm">
          In questo momento non ci sono dati live disponibili. Puoi consultare
          il calendario e i risultati della stagione più recente.
        </p>
        {error ? (
          <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {error}
          </p>
        ) : null}
        <RaceReferences lastRace={lastRace} nextRace={nextRace} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Vai al calendario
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
              Live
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
              {statusLabel(session.status)}
            </span>
          </div>
          <h1 className="text-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {session.meetingName}
          </h1>
          <p className="text-muted mt-1 text-sm">
            {session.sessionName} · {session.sessionType} · {session.year}
          </p>
          <p className="text-subtle mt-0.5 text-xs tabular-nums">
            {formatSessionWindow(session.dateStart, session.dateEnd)}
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
                {connected ? "Connesso" : "In attesa di aggiornamenti"}
              </span>
              <p className="text-subtle text-xs tabular-nums">
                Ultimo aggiornamento:{" "}
                <time dateTime={snapshot.lastUpdate}>
                  {new Date(snapshot.lastUpdate).toLocaleTimeString("it-IT")}
                </time>
              </p>
            </>
          ) : (
            <p className="text-muted">Sessione non in corso</p>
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
          <p>
            La sessione non è attiva e non sono ancora disponibili dati live per
            questo evento.
          </p>
          <RaceReferences lastRace={lastRace} nextRace={nextRace} />
          <Link
            href={`/seasons/${session.year}`}
            className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent mt-4 inline-block rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Vai al calendario {session.year}
          </Link>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile
              label="Giro"
              value={`${formatNumber(snapshot.currentLap)} / ${formatNumber(snapshot.totalLaps)}`}
            />
            <StatTile label="Tempo rimasto" value={snapshot.remaining ?? "—"} />
            <StatTile
              label="Stato pista"
              value={formatTrackLabel(snapshot.trackStatus?.message ?? "—")}
            />
            <StatTile
              label="Aria"
              value={formatWeatherNumber(
                weather?.airTemperature ?? null,
                " °C",
              )}
            />
            {weather ? (
              <>
                <StatTile
                  label="Pista"
                  value={formatWeatherNumber(weather.trackTemperature, " °C")}
                />
                <StatTile
                  label="Umidità"
                  value={formatWeatherNumber(weather.humidity, "%")}
                />
                <StatTile
                  label="Vento"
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
                  label="Pioggia"
                  value={
                    weather.rainfall === null
                      ? "—"
                      : weather.rainfall
                        ? "Sì"
                        : "No"
                  }
                />
              </>
            ) : null}
          </dl>

          <section className="mt-8" aria-labelledby="track-map-title">
            <SectionHeading
              id="track-map-title"
              eyebrow="Pista"
              title="Mappa live"
              description="Posizioni stimate dal timing ufficiale, non coordinate GPS."
            />
            <LiveTrackMap track={track} positions={positions} connected={connected} />
          </section>

          {snapshot.topThree.length > 0 ? (
            <section className="mt-8" aria-labelledby="top-three-title">
              <SectionHeading
                id="top-three-title"
                eyebrow="Ordine di arrivo"
                title="Podio live"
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
              eyebrow="In pista"
              title="Classifica live"
              description="Posizioni, intervalli e gomme aggiornati in tempo reale."
              action={
                <span className="border-line bg-surface-muted text-muted rounded-full border px-2.5 py-1 text-[11px] font-semibold">
                  {positions.length} piloti
                </span>
              }
            />
            {positions.length === 0 ? (
              <p className="border-line-strong text-muted mt-3 rounded-2xl border border-dashed px-6 py-10 text-center text-sm">
                Nessuna posizione disponibile.
              </p>
            ) : (
              <div>
                <div
                  className="border-line bg-surface focus-visible:outline-accent mt-3 overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                  tabIndex={0}
                  role="region"
                  aria-label="Classifica live"
                >
                  <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                    <caption className="sr-only">Classifica live</caption>
                    <thead className="border-line bg-surface-muted text-subtle border-b text-[10px] tracking-[0.08em] uppercase">
                      <tr>
                        <th className="w-14 px-3 py-2.5 text-center font-semibold">
                          Pos
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Pilota</th>
                        <th className="px-3 py-2.5 font-semibold">Team</th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          Griglia
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          Giri
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Gap</th>
                        <th className="px-3 py-2.5 font-semibold">
                          Intervallo
                        </th>
                        <th className="px-3 py-2.5 font-semibold">
                          Ultimo giro
                        </th>
                        <th className="px-3 py-2.5 font-semibold">
                          Miglior giro
                        </th>
                        <th className="px-3 py-2.5 font-semibold">Gomma</th>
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
                  Scorri orizzontalmente per vedere tutte le colonne.
                </p>
              </div>
            )}
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section aria-labelledby="race-control-title">
              <SectionHeading
                id="race-control-title"
                eyebrow="Direzione gara"
                title="Messaggi"
              />
              <div className="border-line bg-surface mt-3 max-h-80 space-y-3 overflow-y-auto rounded-2xl border p-4 shadow-sm">
                {messages.length === 0 ? (
                  <p className="text-muted text-sm">Nessun messaggio.</p>
                ) : (
                  messages.map((message, index) => (
                    <div
                      key={`${message.utc ?? "message"}-${index}`}
                      className="border-line text-ink border-b pb-3 text-sm last:border-0 last:pb-0"
                    >
                      <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
                        {message.lap !== null ? (
                          <span className="font-mono tabular-nums">
                            G{message.lap}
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
                eyebrow="Pista"
                title="Bandiere"
              />
              <div className="border-line bg-surface mt-3 flex min-h-24 flex-wrap content-start gap-2 rounded-2xl border p-4 shadow-sm">
                {flags.length === 0 ? (
                  <p className="text-muted text-sm">Nessuna bandiera attiva.</p>
                ) : (
                  flags.map((flag) => (
                    <span
                      key={flag}
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${flagClasses(flag)}`}
                    >
                      {formatTrackLabel(flag)}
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
}: {
  lastRace: Race | null;
  nextRace: Race | null;
}) {
  if (lastRace === null && nextRace === null) {
    return null;
  }

  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2">
      {lastRace !== null ? (
        <RaceReferenceCard label="Ultima gara" race={lastRace} />
      ) : null}
      {nextRace !== null ? (
        <RaceReferenceCard label="Prossimo evento" race={nextRace} />
      ) : null}
    </div>
  );
}

function RaceReferenceCard({ label, race }: { label: string; race: Race }) {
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
        {formatRaceDate(race.date)} · {race.circuit.name} ·{" "}
        {formatCircuitLocation(race.circuit)}
      </p>
    </Link>
  );
}
