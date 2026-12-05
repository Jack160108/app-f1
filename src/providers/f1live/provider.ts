import { readFile } from "node:fs/promises";

import type { LiveSession, LiveSnapshot } from "@/domain";
import type { LiveProvider } from "../types";

import { createF1LiveClient, type F1LiveClient } from "./client";
import {
  applyFeedTopic,
  createLiveFeedState,
  toLiveSession,
  toLiveSnapshot,
  type LiveFeedState,
} from "./mapper";
import { parseFeedMessage } from "./schemas";

export interface F1LiveProviderOptions {
  client?: F1LiveClient;
  replayFile?: string | null;
  replaySessionFile?: string | null;
  replayIntervalMs?: number;
}

interface ReplayData {
  session: LiveSession;
  messages: Array<{ topic: string; data: unknown; timestamp: string | null }> | null;
}

function replayPath(): string | null {
  const value = process.env.F1_LIVE_REPLAY_FILE?.trim();
  return value ? value : null;
}

function replaySessionPath(): string | null {
  const value = process.env.F1_LIVE_REPLAY_SESSION_FILE?.trim();
  return value ? value : null;
}

function replayInterval(): number | null {
  const value = Number(process.env.F1_LIVE_REPLAY_INTERVAL_MS);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function loadReplaySnapshots(
  state: LiveFeedState,
  file: string,
): Promise<Array<{ topic: string; data: unknown; timestamp: string | null }>> {
  const content = await readFile(file, "utf8");
  const trimmed = content.trim();

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (isRecord(parsed)) {
      const messages: Array<{ topic: string; data: unknown; timestamp: string | null }> = [];
      for (const [topic, data] of Object.entries(parsed)) {
        applyFeedTopic(state, topic, data);
        messages.push({ topic, data, timestamp: null });
      }
      return messages;
    }
  } catch {
    // JSONL fixture: fall through to line-by-line parsing.
  }

  const messages: Array<{ topic: string; data: unknown; timestamp: string | null }> = [];
  for (const line of trimmed.split(/\r?\n/)) {
    if (!line.trim()) {
      continue;
    }
    const parsed: unknown = JSON.parse(line);
    const message = parseFeedMessage(parsed);
    if (message) {
      messages.push(message);
    }
  }
  return messages;
}

async function loadReplayData(
  state: LiveFeedState,
  options: F1LiveProviderOptions,
): Promise<ReplayData | null> {
  const file = options.replayFile ?? replayPath();
  if (!file) {
    return null;
  }

  const sessionFile = options.replaySessionFile ?? replaySessionPath();
  if (sessionFile) {
    const sessionContent = await readFile(sessionFile, "utf8");
    const sessionSnapshot: unknown = JSON.parse(
      sessionContent.replace(/^\uFEFF/, ""),
    );
    if (isRecord(sessionSnapshot)) {
      for (const [topic, data] of Object.entries(sessionSnapshot)) {
        applyFeedTopic(state, topic, data, null);
      }
    }
  }

  const messages = await loadReplaySnapshots(state, file);
  const session = toLiveSession(state, { isLive: true });
  if (!session) {
    return null;
  }
  return { session, messages };
}

export function createF1LiveProvider(
  options: F1LiveProviderOptions = {},
): LiveProvider {
  const client = options.client ?? createF1LiveClient();
  const replayIntervalMs = options.replayIntervalMs ?? replayInterval() ?? 250;
  const state = createLiveFeedState();
  const listeners = new Set<(snapshot: LiveSnapshot) => void>();
  let connectionStop: (() => void) | null = null;
  let replayTimer: ReturnType<typeof setInterval> | null = null;
  let replayCursor = 0;
  let replayState: ReplayData | null = null;
  let session: LiveSession | null = null;
  let started = false;

  function emit(): void {
    const snapshot = toLiveSnapshot(state, {
      isLive: session?.isLive ?? false,
    });
    if (!snapshot) {
      return;
    }
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  function stop(): void {
    connectionStop?.();
    connectionStop = null;
    if (replayTimer) {
      clearInterval(replayTimer);
      replayTimer = null;
    }
    started = false;
  }

  function startReplay(data: ReplayData): void {
    replayState = data;
    replayCursor = 0;
    emit();

    if (!data.messages || data.messages.length === 0) {
      return;
    }

    replayTimer = setInterval(() => {
      if (!replayState || replayIntervalMs <= 0) {
        return;
      }
      const message = replayState.messages?.[replayCursor];
      replayCursor += 1;
      if (!message) {
        if (replayTimer) {
          clearInterval(replayTimer);
          replayTimer = null;
        }
        return;
      }
      applyFeedTopic(state, message.topic, message.data, message.timestamp);
      emit();
    }, replayIntervalMs);
  }

  async function start(): Promise<void> {
    if (started) {
      return;
    }
    started = true;

    const replay = await loadReplayData(state, options).catch(() => null);
    if (replay) {
      session = replay.session;
      startReplay(replay);
      return;
    }

    const info = await client.getSessionInfo();
    if (info) {
      state.sessionInfo = info;
      state.sessionStatus = info.SessionStatus ?? state.sessionStatus;
    }
    session = toLiveSession(state);
    if (!session) {
      return;
    }
    emit();

    if (session.isLive) {
      connectionStop = client.connect({
        onTopic: (topic, data, timestamp) => {
          applyFeedTopic(state, topic, data, timestamp);
          session = toLiveSession(state);
          emit();
        },
      });
    }
  }

  return {
    async getCurrentSession() {
      if (session) {
        return session;
      }
      const replay = await loadReplayData(createLiveFeedState(), options).catch(
        () => null,
      );
      if (replay) {
        session = replay.session;
        return session;
      }
      const info = await client.getSessionInfo();
      if (!info) {
        return null;
      }
      state.sessionInfo = info;
      state.sessionStatus = info.SessionStatus ?? null;
      session = toLiveSession(state);
      return session;
    },

    subscribe(_sessionKey, onUpdate) {
      listeners.add(onUpdate);
      if (session && session.sessionKey === _sessionKey) {
        const snapshot = toLiveSnapshot(state, {
          isLive: session.isLive,
        });
        if (snapshot) {
          onUpdate(snapshot);
        }
      }
      if (!started) {
        void start();
      }

      return () => {
        listeners.delete(onUpdate);
        if (listeners.size === 0) {
          stop();
        }
      };
    },

    replaySession(_sessionKey, onUpdate) {
      listeners.add(onUpdate);
      if (replayState) {
        const snapshot = toLiveSnapshot(state, { isLive: true });
        if (snapshot) {
          onUpdate(snapshot);
        }
      } else {
        void start();
      }

      return () => {
        listeners.delete(onUpdate);
        if (listeners.size === 0) {
          stop();
        }
      };
    },
  };
}

let defaultProvider: LiveProvider | null = null;

export function getF1LiveProvider(): LiveProvider {
  defaultProvider ??= createF1LiveProvider();
  return defaultProvider;
}
