import type {
  LiveMessage,
  LivePosition,
  LiveSession,
  LiveSessionStatus,
  LiveSnapshot,
  LiveTopThreeEntry,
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
  rawTopThreeSchema,
  rawTrackStatusSchema,
  rawWeatherSchema,
  type RawDriverList,
  type RawExtrapolatedClock,
  type RawLapCount,
  type RawRaceControlMessage,
  type RawRaceControlMessages,
  type RawSectorTiming,
  type RawSectors,
  type RawSessionInfo,
  type RawStint,
  type RawTopThree,
  type RawTimingAppLine,
  type RawTimingLine,
  type RawTrackStatus,
  type RawWeather,
} from "./schemas";

export interface NormalizedTimingAppLine extends Omit<
  RawTimingAppLine,
  "Stints"
> {
  Stints?: RawStint[];
}

const MAX_MESSAGES = 100;

interface DriverTrackState {
  lastLap: number | null;
  sector: number;
  sectorStartedAt: number | null;
  sectorDurations: [number | null, number | null, number | null];
  lastValues: [string | null, string | null, string | null];
  progress: number | null;
  lapStartedAt: number | null;
}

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
  topThree: RawTopThree | null;
  lastUpdate: string;
  now: number;
  track: Record<string, DriverTrackState>;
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
    topThree: null,
    lastUpdate: new Date().toISOString(),
    now: Date.now(),
    track: {},
  };
}

function createDriverTrackState(): DriverTrackState {
  return {
    lastLap: null,
    sector: 0,
    sectorStartedAt: null,
    sectorDurations: [null, null, null],
    lastValues: [null, null, null],
    progress: null,
    lapStartedAt: null,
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
  timestamp?: string | null,
): void {
  const now = timestamp ? Date.parse(timestamp) : Date.now();
  if (Number.isFinite(now)) {
    state.now = now;
  }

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
          updateTrackProgress(state, key, line, now);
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
            parsed.data.Message ?? state.trackStatus?.Message ?? "Unknown",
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
            (message) =>
              `${message.Utc ?? ""}|${message.Lap ?? ""}|${message.Message}`,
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
    case "TopThree": {
      const parsed = rawTopThreeSchema.safeParse(data);
      if (parsed.success) {
        state.topThree = parsed.data;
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

  state.lastUpdate = timestamp ?? new Date().toISOString();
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

function normalizeSectors(
  sectors: RawSectors,
): Array<RawSectorTiming | null> {
  if (!sectors) {
    return [null, null, null];
  }
  if (Array.isArray(sectors)) {
    return [
      sectors[0] ?? null,
      sectors[1] ?? null,
      sectors[2] ?? null,
    ];
  }
  return [
    sectors["0"] ?? sectors["1"] ?? null,
    sectors["1"] ?? sectors["2"] ?? null,
    sectors["2"] ?? sectors["3"] ?? null,
  ];
}

function parseTimingMillis(value: { Value?: string } | undefined): number | null {
  const timing = parseTiming(value);
  return timing?.millis ?? null;
}

function updateTrackProgress(
  state: LiveFeedState,
  driverKey: string,
  line: RawTimingLine,
  now: number,
): void {
  const track = state.track[driverKey] ?? createDriverTrackState();
  const lap = line.NumberOfLaps ?? track.lastLap;

  // Detect lap completion (S3) and reset
  if (track.lastLap !== null && lap !== null && lap > track.lastLap) {
    // Lap completed, reset sector state
    track.sector = 0;
    track.sectorStartedAt = now;
    track.lapStartedAt = now;
    track.lastValues = [null, null, null];
    track.progress = 0;
  }
  track.lastLap = lap ?? track.lastLap;

  const sectors = normalizeSectors(line.Sectors);
  for (let i = 0; i < 3; i++) {
    const raw = sectors[i];
    const value = raw?.Value?.trim();
    if (value && value !== track.lastValues[i]) {
      const millis = parseTimingMillis({ Value: value });
      if (millis !== null) {
        track.sectorDurations[i] = millis;
      }
      track.lastValues[i] = value;

      if (i === 0) {
        track.sector = 1;
        track.sectorStartedAt = now;
        track.progress = 1 / 3;
      } else if (i === 1) {
        track.sector = 2;
        track.sectorStartedAt = now;
        track.progress = 2 / 3;
      } else if (i === 2) {
        track.sector = 0;
        track.sectorStartedAt = now;
        track.lapStartedAt = now;
        track.progress = 0;
        track.lastValues = [null, null, null];
      }
    }
  }

  // If no sector data yet but we have timing, set initial progress
  if (track.progress === null && track.lastLap !== null) {
    track.progress = 0;
    track.sectorStartedAt = now;
    track.lapStartedAt = now;
  }

  state.track[driverKey] = track;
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
    circuitShortName: info.Meeting.Circuit?.ShortName ?? null,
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

function computeTrackProgress(track: DriverTrackState, now: number): number | null {
  if (track.progress === null || track.sectorStartedAt === null) {
    return track.progress;
  }
  if (track.sector === 0 && track.lapStartedAt === null) {
    return 0;
  }

  const base = track.sector / 3;
  const expected = track.sectorDurations[track.sector] ?? (track.lapStartedAt ? (now - track.lapStartedAt) / 3 : 30_000);
  if (!expected || expected <= 0) {
    return base;
  }
  const elapsed = Math.max(0, now - track.sectorStartedAt);
  const within = Math.min(0.97, elapsed / expected);
  return Math.min(1, base + within / 3);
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

    const trackState = state.track[driverNumber];
    const trackProgress = trackState ? computeTrackProgress(trackState, state.now) : null;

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
      gridPosition: parsePosition(
        typeof appLine?.GridPos === "string" ? appLine.GridPos : undefined,
      ),
      laps: line.NumberOfLaps ?? null,
      gapToLeader: line.GapToLeader?.trim() || null,
      interval: line.IntervalToPositionAhead?.Value?.trim() || null,
      lastLap: parseTiming(line.LastLapTime),
      bestLap: parseTiming(line.BestLapTime),
      tyre: currentStint?.Compound ?? null,
      tyreAge,
      inPit: line.InPit === true || line.PitOut === true,
      retired: line.Retired === true,
      stopped: line.Stopped === true,
      overallFastest: line.BestLapTime?.OverallFastest === true,
      personalFastest: line.BestLapTime?.PersonalFastest === true,
      trackProgress,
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
      flag: message.Flag ?? null,
      scope: message.Scope ?? null,
      sector: message.Sector ?? null,
      status: message.Status ?? null,
      message: message.Message,
    }))
    .slice(-30);
}

function mapTopThree(state: LiveFeedState): LiveTopThreeEntry[] {
  const topThree = state.topThree;
  if (!topThree || topThree.Withheld === true) {
    return [];
  }

  const entries: LiveTopThreeEntry[] = [];
  for (const line of topThree.Lines ?? []) {
    const position = Number.parseInt(line.Position ?? "", 10);
    if (
      !Number.isInteger(position) ||
      position < 1 ||
      line.ShowPosition === false
    ) {
      continue;
    }
    entries.push({
      position,
      code: line.Tla ?? null,
      name:
        line.FullName ??
        line.BroadcastName ??
        line.Tla ??
        `#${line.RacingNumber ?? position}`,
      team: line.Team ?? null,
      teamColour: line.TeamColour ?? null,
      lapTime: line.LapTime?.trim() ? line.LapTime : null,
      diffToLeader: line.DiffToLeader?.trim() ? line.DiffToLeader : null,
      overallFastest: line.OverallFastest === true,
    });
  }

  return entries.sort((left, right) => left.position - right.position);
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
    topThree: mapTopThree(state),
  };
}
