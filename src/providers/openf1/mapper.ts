import type {
  OpenF1Driver,
  OpenF1Overtake,
  OpenF1PitStop,
  OpenF1RaceControlMessage,
  OpenF1RaceSession,
  OpenF1SessionResult,
  OpenF1Stint,
  OpenF1TeamRadio,
  OpenF1Weather,
} from "./types";
import type {
  RawOpenF1Driver,
  RawOpenF1Overtake,
  RawOpenF1Pit,
  RawOpenF1RaceControl,
  RawOpenF1Session,
  RawOpenF1SessionResult,
  RawOpenF1Stint,
  RawOpenF1TeamRadio,
  RawOpenF1Weather,
} from "./schemas";

export function mapSession(raw: RawOpenF1Session): OpenF1RaceSession {
  return {
    sessionKey: raw.session_key,
    meetingKey: raw.meeting_key,
    year: raw.year,
    name: raw.session_name,
    type: raw.session_type,
    location: raw.location ?? null,
    country: raw.country_name ?? null,
    circuit: raw.circuit_short_name ?? null,
    dateStart: raw.date_start,
    dateEnd: raw.date_end,
  };
}

export function mapDriver(raw: RawOpenF1Driver): OpenF1Driver {
  const fallbackName = [raw.first_name, raw.last_name]
    .filter(Boolean)
    .join(" ");

  return {
    driverNumber: raw.driver_number,
    code: raw.name_acronym ?? null,
    name: raw.full_name ?? raw.broadcast_name ?? fallbackName,
    team: raw.team_name ?? null,
    teamColour: raw.team_colour ?? null,
  };
}

export function mapStint(raw: RawOpenF1Stint): OpenF1Stint {
  return {
    driverNumber: raw.driver_number,
    stintNumber: raw.stint_number,
    lapStart: raw.lap_start,
    lapEnd: raw.lap_end ?? null,
    compound: raw.compound ?? null,
    tyreAgeAtStart: raw.tyre_age_at_start ?? null,
  };
}

export function mapPitStop(raw: RawOpenF1Pit): OpenF1PitStop {
  return {
    driverNumber: raw.driver_number,
    lap: raw.lap_number,
    date: raw.date,
    duration: raw.pit_duration ?? null,
    laneDuration: raw.lane_duration ?? null,
    stopDuration: raw.stop_duration ?? null,
  };
}

export function mapWeather(raw: RawOpenF1Weather): OpenF1Weather {
  return {
    date: raw.date,
    airTemperature: raw.air_temperature ?? null,
    trackTemperature: raw.track_temperature ?? null,
    humidity: raw.humidity ?? null,
    pressure: raw.pressure ?? null,
    rainfall: raw.rainfall ?? null,
    windDirection: raw.wind_direction ?? null,
    windSpeed: raw.wind_speed ?? null,
  };
}

export function mapRaceControl(
  raw: RawOpenF1RaceControl,
): OpenF1RaceControlMessage {
  return {
    date: raw.date,
    lap: raw.lap_number ?? null,
    category: raw.category,
    flag: raw.flag ?? null,
    scope: raw.scope ?? null,
    driverNumber: raw.driver_number ?? null,
    message: raw.message,
  };
}

export function mapTeamRadio(raw: RawOpenF1TeamRadio): OpenF1TeamRadio {
  return {
    date: raw.date,
    driverNumber: raw.driver_number,
    recordingUrl: raw.recording_url,
  };
}

export function mapSessionResult(
  raw: RawOpenF1SessionResult,
): OpenF1SessionResult {
  return {
    position: raw.position ?? null,
    driverNumber: raw.driver_number,
    laps: raw.number_of_laps ?? null,
    points: raw.points ?? null,
    dnf: raw.dnf ?? false,
    dns: raw.dns ?? false,
    dsq: raw.dsq ?? false,
    duration: raw.duration ?? null,
    gapToLeader: raw.gap_to_leader ?? null,
  };
}

export function mapOvertake(raw: RawOpenF1Overtake): OpenF1Overtake {
  return {
    date: raw.date,
    overtakingDriverNumber: raw.overtaking_driver_number,
    overtakenDriverNumber: raw.overtaken_driver_number,
    position: raw.position,
  };
}
