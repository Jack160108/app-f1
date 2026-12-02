import type {
  LiveMessage,
  LivePosition,
  LiveSession,
  LiveSessionStatus,
  LiveSnapshot,
  LiveWeather,
  Timing,
} from "@/domain";

import {
  rawDriverListSchema,
  rawExtrapolatedClockSchema,
  rawHeartbeatSchema,
  rawLapCountSchema,
  rawRaceControlMessagesSchema,
  rawSessionInfoSchema,
  rawSessionStatusSchema,
  rawTimingAppDataSchema,
  rawTimingDataSchema,
  rawTrackStatusSchema,
  rawWeatherSchema,
  type RawDriverList,
  type RawExtrapolatedClock,
  type RawLapCount,
  type RawRaceControlMessage,
  type RawRaceControlMessages,
  type RawSessionInfo,
  type RawStint,
  type RawTimingAppLine,
  type RawTimingLine,
  type RawTrackStatus,
  type RawWeather,
} from "./schemas";

export interface NormalizedTimingAppLine
  extends Omit<RawTimingAppLine, "Stints"> {
  Stints?: RawStint[];
}

const MAX_MESSAGES = 100;

export interface LiveFeedState {
  sessionInfo: RawSessionInfo | null;
  sessionStatus: string | null;
  drivers: RawDriverList;
  timingLines: Record<string, RawTimingLine>;
  appLines: Record<string, NormalizedTimingAppLine>;
  lapCount: RawLapCount;
  trackStatus: RawTrackStatus | null;
  weather: RawWeather | null;
  clock: RawExtrapolatedClock | null;
  messages: RawRaceControlMessage[];
  lastUpdate: string;
}

export function createLiveFeedState(): LiveFeedState {
  return {
    sessionInfo: null,
    sessionStatus: null,
    drivers: {},
    timingLines: {},
    appLines: {},
    lapCount: {},
    trackStatus: null,
    weather: null,
    clock: null,
    messages: [],
    lastUpdate: new Date().toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isKeyframe(data: unknown): boolean {
  return isRecord(data) && data._kf === true;
}

function parseMessageList(
  parsed: RawRaceControlMessages,
): RawRaceControlMessage[] {
  const messages = parsed.Messages;
  if (Array.isArray(messages)) {
    return messages;
  }
  if (isRecord(messages)) {
    return Object.values(messages);
  }
  return [];
}

export function applyFeedTopic(
  state: LiveFeedState,
  topic: string,
  data: unknown,
): void {
  switch (topic) {
    case "SessionInfo": {
      const parsed = rawSessionInfoSchema.safeParse(data);
      if (parsed.success) {
        state.sessionInfo = parsed.data;
        if (parsed.data.SessionStatus) {
          state.sessionStatus = parsed.data.SessionStatus;
        }
      }
      break;
    }
    case "SessionStatus": {
      const parsed = rawSessionStatusSchema.safeParse(data);
      if (parsed.success && parsed.data.Status) {
        state.sessionStatus = parsed.data.Status;
      }
      break;
    }
    case "TimingData": {
      const parsed = rawTimingDataSchema.safeParse(data);
      if (parsed.success && parsed.data.Lines) {
        for (const [key, line] of Object.entries(parsed.data.Lines)) {
          state.timingLines[key] = { ...state.timingLines[key], ...line };
        }
      }
      break;
    }
    case "TimingAppData": {
      const parsed = rawTimingAppDataSchema.safeParse(data);
      if (parsed.success && parsed.data.Lines) {
        for (const [key, line] of Object.entries(parsed.data.Lines)) {
          const { Stints, ...rest } = line;
          state.appLines[key] = {
            ...state.appLines[key],
            ...rest,
            ...(Stints
              ? { Stints: mergeStints(state.appLines[key]?.Stints, Stints) }
              : {}),
          };
        }
      }
      break;
    }
    case "DriverList": {
      const normalized = isRecord(data)
        ? Object.fromEntries(
            Object.entries(data).filter(([key]) => key !== "_kf"),
          )
        : data;
      const parsed = rawDriverListSchema.safeParse(normalized);
      if (parsed.success) {
        for (const [key, driver] of Object.entries(parsed.data)) {
          state.drivers[driver.RacingNumber ?? key] = {
            ...state.drivers[driver.RacingNumber ?? key],
            ...driver,
          };
        }
      }
      break;
    }
    case "LapCount": {
      const parsed = rawLapCountSchema.safeParse(data);
      if (parsed.success) {
        state.lapCount = { ...state.lapCount, ...parsed.data };
      }
      break;
    }
    case "TrackStatus": {
      const parsed = rawTrackStatusSchema.safeParse(data);
      if (parsed.success && parsed.data.Status !== undefined) {
        state.trackStatus = {
          Status: String(parsed.data.Status),
          Message:
            parsed.data.Message ??
            state.trackStatus?.Message ??
            "Unknown",
        };
      }
      break;
    }
    case "WeatherData": {
      const parsed = rawWeatherSchema.safeParse(data);
      if (parsed.success) {
        state.weather = { ...state.weather, ...parsed.data };
      }
      break;
    }
    case "ExtrapolatedClock": {
      const parsed = rawExtrapolatedClockSchema.safeParse(data);
      if (parsed.success) {
        state.clock = { ...state.clock, ...parsed.data };
      }
      break;
    }
    case "RaceControlMessages": {
      const parsed = rawRaceControlMessagesSchema.safeParse(data);
      if (!parsed.success) {
        break;
      }
      const incoming = parseMessageList(parsed.data);
      if (isKeyframe(data)) {
        state.messages = incoming;
      } else {
        const seen = new Set(
          state.messages.map(
            (message) => `${message.Utc ?? ""}|${message.Lap ?? ""}|${message.Message}`,
          ),
        );
        for (const message of incoming) {
          const key = `${message.Utc ?? ""}|${message.Lap ?? ""}|${message.Message}`;
          if (!seen.has(key)) {
            state.messages.push(message);
            seen.add(key);
          }
        }
        state.messages = state.messages.slice(-MAX_MESSAGES);
      }
      break;
    }
    case "Heartbeat": {
      rawHeartbeatSchema.safeParse(data);
      break;
    }
    default:
      return;
  }

  state.lastUpdate = new Date().toISOString();
}

function normalizeStints(
  stints: NonNullable<RawTimingAppLine["Stints"]>,
): RawStint[] {
  if (Array.isArray(stints)) {
    return stints;
  }

  const result: RawStint[] = [];
  for (const [index, stint] of Object.entries(stints)) {
    result[Number(index)] = stint;
  }
  return result;
}

function mergeStints(
  existing: RawStint[] | undefined,
  incoming: NonNullable<RawTimingAppLine["Stints"]>,
): RawStint[] {
  const merged: RawStint[] = [...(existing ?? [])];
  const next = normalizeStints(incoming);

  next.forEach((stint, index) => {
    if (!stint) {
      return;
    }
    merged[index] = { ...merged[index], ...stint };
  });

  return merged;
}

function parsePosition(value: string | undefined): number | null {
  if (!value) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") {
    return null;
  }
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTiming(value: { Value?: string } | undefined): Timing | null {
  const time = value?.Value?.trim();
  if (!time) {
    return null;
  }

  const parts = time.split(":");
  let millis: number | null = null;
  if (parts.length === 2) {
    const minutes = Number.parseInt(parts[0], 10);
    const seconds = Number.parseFloat(parts[1]);
    if (Number.isFinite(minutes) && Number.isFinite(seconds)) {
      millis = Math.round(minutes * 60_000 + seconds * 1000);
    }
  } else if (parts.length === 1) {
    const seconds = Number.parseFloat(parts[0]);
    if (Number.isFinite(seconds)) {
      millis = Math.round(seconds * 1000);
    }
  }

  return { time, millis };
}

function mapStatus(status: string | null): LiveSessionStatus {
  const normalized = (status ?? "").toLowerCase();
  if (normalized.includes("abort") || normalized.includes("cancel")) {
    return "cancelled";
  }
  if (
    normalized.includes("final") ||
    normalized.includes("finish") ||
    normalized.includes("end")
  ) {
    return "completed";
  }
  if (normalized.includes("start") || normalized.includes("progress")) {
    return "in_progress";
  }
  return "not_started";
}

function parseOffsetMs(offset: string | undefined): number {
  if (!offset) {
    return 0;
  }
  const match = offset.match(/^([+-])?(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) {
    return 0;
  }
  const sign = match[1] === "-" ? -1 : 1;
  const hours = Number.parseInt(match[2], 10);
  const minutes = Number.parseInt(match[3], 10);
  const seconds = Number.parseInt(match[4], 10);
  return sign * (hours * 3_600_000 + minutes * 60_000 + seconds * 1000);
}

function parseSessionDate(
  value: string | undefined,
  offset: string | undefined,
): number | null {
  if (!value) {
    return null;
  }
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/.test(value);
  const timestamp = Date.parse(hasTimezone ? value : `${value}Z`);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  return timestamp - parseOffsetMs(offset);
}

export function isSessionLive(
  sessionInfo: RawSessionInfo | null,
  sessionStatus: string | null,
  now = Date.now(),
): boolean {
  if (!sessionInfo) {
    return false;
  }
  const status = sessionStatus ?? sessionInfo.SessionStatus ?? null;
  const mapped = mapStatus(status);
  if (mapped === "completed" || mapped === "cancelled") {
    return false;
  }
  const start = parseSessionDate(sessionInfo.StartDate, sessionInfo.GmtOffset);
  const end = parseSessionDate(sessionInfo.EndDate, sessionInfo.GmtOffset);
  if (start === null || end === null) {
    return mapped === "in_progress";
  }
  return now >= start - 15 * 60_000 && now <= end + 30 * 60_000;
}

export function toLiveSession(
  state: LiveFeedState,
  options: { isLive?: boolean } = {},
): LiveSession | null {
  const info = state.sessionInfo;
  if (!info) {
    return null;
  }
  const year = Number.parseInt(info.StartDate.slice(0, 4), 10);
  const mappedStatus = mapStatus(
    state.sessionStatus ?? info.SessionStatus ?? null,
  );
  const isLive = options.isLive ?? isSessionLive(info, state.sessionStatus);
  const status =
    isLive && mappedStatus === "not_started" ? "in_progress" : mappedStatus;

  return {
    sessionKey: info.Key,
    meetingKey: info.Meeting.Key,
    meetingName: info.Meeting.Name,
    sessionName: info.Name,
    sessionType: info.Type ?? info.Name,
    dateStart: info.StartDate,
    dateEnd: info.EndDate,
    year: Number.isInteger(year) ? year : new Date().getFullYear(),
    status,
    isLive,
  };
}

function mapWeather(weather: RawWeather | null): LiveWeather | null {
  if (!weather) {
    return null;
  }
  const rainfall = parseNumber(weather.Rainfall);

  return {
    airTemperature: parseNumber(weather.AirTemp),
    trackTemperature: parseNumber(weather.TrackTemp),
    humidity: parseNumber(weather.Humidity),
    windSpeed: parseNumber(weather.WindSpeed),
    windDirection: parseNumber(weather.WindDirection),
    rainfall: rainfall === null ? null : rainfall > 0,
  };
}

function mapPositions(state: LiveFeedState): LivePosition[] {
  const keys = new Set([
    ...Object.keys(state.drivers),
    ...Object.keys(state.timingLines),
  ]);
  const positions: LivePosition[] = [];

  for (const key of keys) {
    const line = state.timingLines[key];
    const position = parsePosition(line?.Position);
    if (!line || position === null || line.ShowPosition === false) {
      continue;
    }

    const driverNumber = line.RacingNumber ?? key;
    const driver = state.drivers[driverNumber] ?? state.drivers[key] ?? {};
    const appLine = state.appLines[driverNumber] ?? state.appLines[key];
    const stints = appLine?.Stints ?? [];
    const currentStint = stints.at(-1);
    const currentLap = state.lapCount.CurrentLap ?? null;
    const tyreAge =
      currentStint?.TotalLaps ??
      (currentStint?.LapStart !== undefined && currentLap !== null
        ? Math.max(0, currentLap - currentStint.LapStart + 1)
        : null);

    positions.push({
      driverNumber,
      code: driver.Tla ?? null,
      name:
        driver.FullName ??
        driver.BroadcastName ??
        ([driver.FirstName, driver.LastName].filter(Boolean).join(" ") ||
          `#${driverNumber}`),
      team: driver.TeamName ?? null,
      teamColour: driver.TeamColour ?? null,
      position,
      laps: line.NumberOfLaps ?? null,
      gapToLeader: line.GapToLeader?.trim() || null,
      interval: line.IntervalToPositionAhead?.Value?.trim() || null,
      lastLap: parseTiming(line.LastLapTime),
      bestLap: parseTiming(line.BestLapTime),
      tyre: currentStint?.Compound ?? null,
      tyreAge,
      inPit: line.InPit === true || line.PitOut === true,
      retired: line.Retired === true,
    });
  }

  return positions.sort((a, b) => a.position - b.position);
}

function mapMessages(state: LiveFeedState): LiveMessage[] {
  return state.messages
    .map((message) => ({
      utc: message.Utc ?? null,
      lap: message.Lap ?? null,
      category: message.Category ?? null,
      message: message.Message,
    }))
    .slice(-30);
}

function collectFlags(state: LiveFeedState): string[] {
  const flags = new Set<string>();
  if (state.trackStatus?.Message) {
    flags.add(state.trackStatus.Message);
  }
  for (const message of state.messages) {
    if (message.Flag) {
      flags.add(message.Flag);
    }
  }
  return Array.from(flags).slice(-10);
}

export function toLiveSnapshot(
  state: LiveFeedState,
  options: { isLive?: boolean } = {},
): LiveSnapshot | null {
  const session = toLiveSession(state, options);
  if (!session) {
    return null;
  }

  return {
    session,
    currentLap: state.lapCount.CurrentLap ?? null,
    totalLaps: state.lapCount.TotalLaps ?? null,
    remaining: state.clock?.Remaining ?? null,
    lastUpdate: state.lastUpdate,
    positions: mapPositions(state),
    weather: mapWeather(state.weather),
    trackStatus: state.trackStatus
      ? {
          status: String(state.trackStatus.Status),
          message: state.trackStatus.Message ?? "Unknown",
        }
      : null,
    flags: collectFlags(state),
    messages: mapMessages(state),
  };
}
