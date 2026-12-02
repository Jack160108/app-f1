"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  liveSessionSchema,
  liveSnapshotSchema,
  type LiveSession,
  type LiveSnapshot,
} from "@/domain";

interface LivePageState {
  session: LiveSession | null;
  snapshot: LiveSnapshot | null;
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

function useLiveFeed(): LivePageState {
  const [state, setState] = useState<LivePageState>({
    session: null,
    snapshot: null,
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
        setState((prev) => ({
          ...prev,
          session,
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
          setState({
            session: snapshot.session,
            snapshot,
            loading: false,
            connected: true,
            error: null,
          });
        });

        source.addEventListener("error", (event) => {
          if (!active) {
            return;
          }
          if ((event as MessageEvent<unknown>).data !== undefined) {
            return;
          }
          scheduleRetry();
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
      return "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
    case "cancelled":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    default:
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
  }
}

export default function LivePage() {
  const { session, snapshot, loading, connected, error } = useLiveFeed();

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-20">
        <span className="mr-3 inline-block h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-red-600" />
        <span className="text-lg font-medium">Caricamento del live…</span>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
          Live
        </p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
          Nessuna sessione live
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          In questo momento non ci sono dati live disponibili. Puoi consultare
          il calendario e i risultati della stagione più recente.
        </p>
        {error ? (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
              Live
            </p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${statusClasses(session.status)}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  connected
                    ? "animate-pulse bg-emerald-500"
                    : "bg-zinc-400 dark:bg-zinc-500"
                }`}
              />
              {statusLabel(session.status)}
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            {session.meetingName}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {session.sessionName} · {session.year}
          </p>
        </div>

        <div className="text-sm text-zinc-500 dark:text-zinc-400">
          {snapshot ? (
            <>
              <p>
                Ultimo aggiornamento:{" "}
                <time dateTime={snapshot.lastUpdate}>
                  {new Date(snapshot.lastUpdate).toLocaleTimeString("it-IT")}
                </time>
              </p>
              <p className="mt-0.5">
                {connected ? "Connesso" : "In attesa di aggiornamenti"}
              </p>
            </>
          ) : (
            <p>Sessione non in corso</p>
          )}
        </div>
      </div>

      {error ? (
        <p
          role="status"
          className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          {error}
        </p>
      ) : null}

      {!snapshot ? (
        <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <p>
            La sessione non è attiva e non sono ancora disponibili dati live per
            questo evento.
          </p>
          <Link
            href={`/seasons/${session.year}`}
            className="mt-4 inline-block rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            Vai al calendario {session.year}
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Giro" value={`${formatNumber(snapshot.currentLap)} / ${formatNumber(snapshot.totalLaps)}`} />
            <Stat label="Tempo rimasto" value={snapshot.remaining ?? "—"} />
            <Stat
              label="Stato pista"
              value={snapshot.trackStatus?.message ?? "—"}
            />
            <Stat
              label="Meteo"
              value={
                weather?.airTemperature === null ||
                weather?.airTemperature === undefined
                  ? "—"
                  : `${weather.airTemperature.toFixed(1)} °C`
              }
            />
          </div>

          <section className="mt-8">
            <h2 className="text-lg font-bold tracking-tight">
              Classifica live
            </h2>
            {positions.length === 0 ? (
              <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
                Nessuna posizione disponibile.
              </p>
            ) : (
              <div
                className="mt-3 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                tabIndex={0}
                role="region"
                aria-label="Classifica live"
              >
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 text-left text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:border-zinc-800 dark:text-zinc-400">
                      <th className="px-3 py-2.5">Pos</th>
                      <th className="px-3 py-2.5">Pilota</th>
                      <th className="px-3 py-2.5">Team</th>
                      <th className="px-3 py-2.5">Giri</th>
                      <th className="px-3 py-2.5">Gap</th>
                      <th className="px-3 py-2.5">Intervallo</th>
                      <th className="px-3 py-2.5">Ultimo giro</th>
                      <th className="px-3 py-2.5">Miglior giro</th>
                      <th className="px-3 py-2.5">Gomma</th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((position) => (
                      <tr
                        key={position.driverNumber}
                        className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                      >
                        <td className="px-3 py-2 font-semibold tabular-nums">
                          {position.position}
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-4 w-1 rounded-full"
                              style={{
                                backgroundColor: position.teamColour
                                  ? `#${position.teamColour}`
                                  : "#71717a",
                              }}
                            />
                            <span className="font-semibold">
                              {position.code ?? position.driverNumber}
                            </span>
                            <span className="hidden text-zinc-500 sm:inline dark:text-zinc-400">
                              {position.name}
                            </span>
                            {position.inPit ? (
                              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 uppercase dark:bg-amber-950 dark:text-amber-300">
                                Pit
                              </span>
                            ) : null}
                            {position.retired ? (
                              <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-red-800 uppercase dark:bg-red-950 dark:text-red-300">
                                Rit
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                          {position.team ?? "—"}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatNumber(position.laps)}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {position.gapToLeader ?? "—"}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {position.interval ?? "—"}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatTiming(position.lastLap)}
                        </td>
                        <td className="px-3 py-2 tabular-nums">
                          {formatTiming(position.bestLap)}
                        </td>
                        <td className="px-3 py-2">
                          {position.tyre ?? "—"}
                          {position.tyreAge !== null
                            ? ` (${position.tyreAge})`
                            : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section>
              <h2 className="text-lg font-bold tracking-tight">
                Direzione gara
              </h2>
              <div className="mt-3 max-h-80 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                {messages.length === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Nessun messaggio.
                  </p>
                ) : (
                  messages.map((message, index) => (
                    <p
                      key={`${message.utc ?? "message"}-${index}`}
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

            <section>
              <h2 className="text-lg font-bold tracking-tight">Bandiere</h2>
              <div className="mt-3 flex flex-wrap gap-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                {flags.length === 0 ? (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Nessuna bandiera attiva.
                  </p>
                ) : (
                  flags.map((flag) => (
                    <span
                      key={flag}
                      className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {flag}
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
    </div>
  );
}
