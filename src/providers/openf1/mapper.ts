import type {
  MappedLap,
  MappedPitStop,
  MappedWeather,
  MappedSession,
} from "./types";

export function mapLap(raw: unknown): MappedLap {
  const driverCode =
    (raw as { driver: { permanent_number: string | null } }).driver
      .permanent_number !== null
      ? (raw as { driver: { permanent_number: string } }).driver.permanent_number.substring(0, 3)
      : null;

  return {
    driverId: (raw as { driver_id: string }).driver_id,
    driver: {
      id: (raw as { driver: { driver_id: string } }).driver.driver_id,
      code: driverCode,
      firstName: (raw as { driver: { first_name: string } }).driver.first_name,
      lastName: (raw as { driver: { last_name: string } }).driver.last_name,
      nationality:
        (raw as { driver: { country_code: string } }).driver.country_code ??
        null,
    } as MappedLap["driver"],
    lapNumber: (raw as { lap_number: number }).lap_number,
    stint: (raw as { stint?: string }).stint ?? null,
    duration: (raw as { duration?: string }).duration ?? null,
    date: (raw as { date: string }).date,
    time: (raw as { time: string }).time,
    isPersonalBest: (raw as { is_personal_best?: boolean }).is_personal_best ?? false,
  };
}

export function mapPitStop(raw: unknown): MappedPitStop {
  return {
    driverId: (raw as { driver_id: string }).driver_id,
    driver: {
      id: (raw as { driver: { driver_id: string } }).driver.driver_id,
      code:
        (raw as { driver: { permanent_number: string | null } }).driver
          .permanent_number !== null
          ? (raw as { driver: { permanent_number: string } }).driver.permanent_number.substring(0, 3)
          : null,
      firstName: (raw as { driver: { first_name: string } }).driver.first_name,
      lastName: (raw as { driver: { last_name: string } }).driver.last_name,
      nationality:
        (raw as { driver: { country_code: string } }).driver.country_code ?? null,
    } as MappedPitStop["driver"],
    lap: (raw as { lap_number: number }).lap_number,
    duration: (raw as { duration?: string }).duration ?? null,
    time: (raw as { time?: string }).time ?? null,
    pitDuration: (raw as { pit_duration?: string }).pit_duration ?? null,
  };
}

export function mapWeather(raw: unknown): MappedWeather {
  return {
    temperature: (raw as { air_temperature?: number }).air_temperature ?? null,
    trackTemperature: (raw as { track_temperature?: number }).track_temperature ?? null,
    humidity: (raw as { air_humidity?: number }).air_humidity ?? null,
    windSpeed: (raw as { wind_speed?: number }).wind_speed ?? null,
    windDirection: (raw as { wind_direction?: number }).wind_direction ?? null,
    precipitation: (raw as { precipitation?: number }).precipitation ?? null,
    rainIntensity: (raw as { rain_intensity?: number }).rain_intensity ?? null,
    rainStartTimestamp: (raw as { rain_start_timestamp?: string }).rain_start_timestamp ?? null,
    location: (raw as { location?: string }).location ?? null,
    timeStamp: (raw as { time_stamp?: string }).time_stamp ?? null,
  };
}

export function mapSession(raw: unknown): MappedSession {
  return {
    sessionKey: (raw as { session_key: number }).session_key,
    sessionName: (raw as { session_name: string }).session_name,
    sessionType: (raw as { session_type: string }).session_type,
    dateStart: (raw as { date_start: string }).date_start,
    dateEnd: (raw as { date_end: string }).date_end,
    meetingKey: (raw as { meeting_key: number }).meeting_key,
    circuitKey: (raw as { circuit_key: number }).circuit_key,
    countryCode: (raw as { country_code: string }).country_code,
    year: (raw as { year: number }).year,
    gmtOffset: (raw as { gmt_offset?: string }).gmt_offset ?? "",
    isCancelled: (raw as { is_cancelled: boolean }).is_cancelled,
  };
}