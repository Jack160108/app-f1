import type { MappedLap, MappedPitStop, MappedWeather, MappedSession } from "./types";

export function mapLap(raw: any): MappedLap {
  const driver = raw.driver
    ? {
        id: raw.driver.driver_id,
        code: raw.driver.permanent_number !== null ? raw.driver.permanent_number.substring(0, 3) : null,
        firstName: raw.driver.first_name,
        lastName: raw.driver.last_name,
        nationality: raw.driver.country_code ?? null,
      }
    : {
        id: "",
        code: null,
        firstName: "",
        lastName: "",
        nationality: null,
      };

  return {
    driverId: raw.driver_id,
    driver,
    lapNumber: raw.lap_number,
    stint: raw.stint ?? null,
    duration: raw.duration ?? null,
    date: raw.date,
    time: raw.time,
    isPersonalBest: raw.is_personal_best ?? false,
  };
}

export function mapPitStop(raw: any): MappedPitStop {
  const driver = raw.driver
    ? {
        id: raw.driver.driver_id,
        code: raw.driver.permanent_number !== null ? raw.driver.permanent_number.substring(0, 3) : null,
        firstName: raw.driver.first_name,
        lastName: raw.driver.last_name,
        nationality: raw.driver.country_code ?? null,
      }
    : {
        id: "",
        code: null,
        firstName: "",
        lastName: "",
        nationality: null,
      };

  return {
    driverId: raw.driver_id,
    driver,
    lap: raw.lap_number,
    duration: raw.duration ?? null,
    time: raw.time ?? null,
    pitDuration: raw.pit_duration ?? null,
  };
}

export function mapWeather(raw: any): MappedWeather {
  return {
    temperature: raw.air_temperature ?? null,
    trackTemperature: raw.track_temperature ?? null,
    humidity: raw.air_humidity ?? null,
    windSpeed: raw.wind_speed ?? null,
    windDirection: raw.wind_direction ?? null,
    precipitation: raw.precipitation ?? null,
    rainIntensity: raw.rain_intensity ?? null,
    rainStartTimestamp: raw.rain_start_timestamp ?? null,
    location: raw.location ?? null,
    timeStamp: raw.time_stamp ?? null,
  };
}

export function mapSession(raw: any): MappedSession {
  return {
    sessionKey: raw.session_key,
    sessionName: raw.session_name,
    sessionType: raw.session_type,
    dateStart: raw.date_start,
    dateEnd: raw.date_end,
    meetingKey: raw.meeting_key,
    circuitKey: raw.circuit_key,
    countryCode: raw.country_code,
    year: raw.year,
    gmtOffset: raw.gmt_offset ?? "",
    isCancelled: raw.is_cancelled,
  };
}