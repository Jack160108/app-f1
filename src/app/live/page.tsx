import { useEffect, useState } from "react";
import { getOpenF1Provider } from "@/providers";
import { LiveSnapshot } from "@/domain";

function useLiveSession() {
  const [state, setState] = useState<{
    session: {
      sessionKey: number;
      meetingKey: number;
      sessionName: string;
      sessionType: string;
      year: number;
      status: "not_started" | "in_progress" | "completed" | "cancelled";
      action: string;
    } | null;
    isLive: boolean;
    loading: boolean;
    error: string | null;
    lastUpdate: string | null;
    positions: import("@/domain").Position[];
    messages: string[];
    flags: string[];
    positionCount: number;
  }>({
    session: null,
    isLive: false,
    loading: true,
    error: null,
    lastUpdate: null,
    positions: [],
    messages: [],
    flags: [],
    positionCount: 0,
  });

  useEffect(() => {
    let active = true;

    async function init() {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const provider = getOpenF1Provider();
        const resp = await fetch("/api/live", {
          headers: {
            "User-Agent": "PITWALL/0.1.0",
          },
        });

        if (!resp.ok) {
          throw new Error("Network error");
        }

        const data = await resp.json();

        if (data.session && data.isLive) {
          setState({
            session: {
              sessionKey: data.session.sessionKey,
              meetingKey: data.session.meetingKey,
              sessionName: data.session.sessionName,
              sessionType: data.session.sessionType,
              year: data.session.year,
              status: "not_started",
              action: "",
            },
            isLive: true,
            loading: false,
            error: null,
            lastUpdate: new Date().toLocaleTimeString("it-IT"),
            positions: [],
            messages: [],
            flags: [],
            positionCount: 0,
          });

          const es = new EventSource("/api/live/stream", {
          withCredentials: "omit",
        } as any);

          es.onmessage = (event) => {
            if (!active) return;
            const msg = event.data as string;
            try {
              const snapshot: LiveSnapshot = JSON.parse(msg);
              setState((prev) => ({
                ...prev,
                session: {
                  sessionKey: snapshot.sessionKey,
                  meetingKey: snapshot.meetingKey,
                  sessionName: snapshot.sessionName,
                  sessionType: snapshot.sessionType,
                  year: snapshot.year,
                  status:
                    snapshot.sessionType === "unknown"
                      ? "not_started" as const
                      : snapshot.sessionType as "not_started" | "in_progress" | "completed" | "cancelled",
                  action: "",
                },
                positions: snapshot.positions,
                messages: snapshot.messages,
                flags: snapshot.flags,
                positionCount: snapshot.positionCount,
                lastUpdate: new Date().toLocaleTimeString("it-IT"),
              }));
            } catch {
              // ignore parse errors
            }
          };

          es.onerror = () => {
            if (!active) return;
            es.close();
            if (active) {
              setState((prev) => ({ ...prev, error: "Connessione persa, riconnessione in corso..." }));
              setTimeout(init, 3000);
            }
          };

          return () => {
            active = false;
            es.close();
          };
        } else {
          setState({
            session: null,
            isLive: false,
            loading: false,
            error: null,
            lastUpdate: null,
            positions: [],
            messages: [],
            flags: [],
            positionCount: 0,
          });
        }
      } catch (err) {
        setState({
          session: null,
          isLive: false,
          loading: false,
          error: err instanceof Error ? err.message : "Errore sconosciuto",
          lastUpdate: null,
          positions: [],
          messages: [],
          flags: [],
          positionCount: 0,
        });
      }
    }

    init();

    return () => {
      active = false;
    };
  }, []);

  return state;
}

export default function LivePage() {
  const {
    session,
    isLive,
    loading,
    error,
    lastUpdate,
    positions,
    messages,
    flags,
    positionCount,
  } = useLiveSession();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-16 text-center">
        <span className="animate-spin inline-block h-6 w-6 border-2 border-current border-transparent rounded-full"></span>
        <span className="ml-4 text-lg font-medium">Caricamento...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 p-8">
        <h1 className="text-2xl font-bold mb-4">Errore</h1>
        <p className="text-zinc-600 mb-6">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Riprova
        </button>
      </div>
    );
  }

  if (!isLive || !session?.sessionKey) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-white p-8">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white mb-6">
            Nessuna sessione live
          </h1>

          <p className="text-zinc-600 mb-6">
            Non ci sono sessioni live in questo momento. Dai un'occhiata al
            calendario delle prossime gare o alla stagione più recente.
          </p>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <h2 className="text-xl font-medium text-zinc-900 dark:text-white mb-4">Ultima gara</h2>
              <p className="text-zinc-500">Nessuna gara recente disponibile</p>
            </div>
            <div>
              <h2 className="text-xl font-medium text-zinc-900 dark:text-white mb-4">Prossimo evento</h2>
              <p className="text-zinc-500">Nessun evento imminente programmato</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 mb-8 shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
                {session.sessionName}
              </h1>
              <p className="text-zinc-500 text-sm">
                {session.sessionType} {session.year}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded text-xs">
                {session.sessionType === "in_progress"
                  ? "bg-green-100 text-green-800"
                  : session.sessionType === "not_started"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-gray-200 text-gray-700"}
              </span>
              {session.sessionType}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="text-zinc-500 text-sm mb-2">Ultimo aggiornamento</p>
              <p className="text-zinc-600 font-medium">{lastUpdate}</p>
            </div>
            <div>
              <p className="text-zinc-500 text-sm mb-2">Posizioni</p>
              <p className="text-zinc-600 font-medium" id="position-count">
                {positionCount} piloti
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-medium text-zinc-900 dark:text-white mb-4">
              Posizioni attuali
            </h2>
            <div className="overflow-x-auto rounded-lg bg-white dark:bg-zinc-800 shadow-sm">
              <table className="w-full min-w-max">
                <thead>
                  <tr className="border-b dark:border-zinc-700">
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "60px" }}>Pos.</th>
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "200px" }}>Pilota</th>
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "100px" }}>Team</th>
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "140px" }}>Giri</th>
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "140px" }}>Tempo/Gap</th>
                    <th className="text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 sticky:left top-0 left-0 bg-white dark:bg-zinc-800 px-3 py-2" style={{ width: "80px" }}>Vel. giro</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((pos) => (
                    <tr key={pos.driverId} className="border-b dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                      <td className="text-center px-3 py-2 text-zinc-600 dark:text-zinc-400">{pos.position}</td>
                      <td className="px-3 py-2 font-medium text-zinc-900 dark:text-white">
                        {pos.driverId}
                      </td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{pos.interval || "-"}</td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{pos.timeGap || "-"}</td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{pos.fastestLap ? "✓" : "-"}</td>
                    </tr>
                  )) || (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-zinc-500">
                        Caricamento posizioni...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-medium text-zinc-900 dark:text-white mb-4">
              Messaggi direzione gara
            </h2>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {messages.map((msg, idx) => (
                <p key={msg} className="text-zinc-600 text-sm">
                  {msg}
                </p>
              )) || (
                <p className="text-zinc-500 text-sm">Nessun messaggio</p>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-medium text-zinc-900 dark:text-white mb-4">
              Bandiere
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {flags.map((flag) => (
                <span
                  key={flag}
                  className="flex items-center justify-center px-3 py-1 rounded text-xs"
                >
                  {flag}
                </span>
              )) || (
                <span className="text-zinc-500 text-sm">Nessuna bandiera</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}