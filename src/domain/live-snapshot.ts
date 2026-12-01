import type { Timing } from "./common";

export interface Position {
  driverId: string;
  position: number;
  timeGap: string | null;
  fastestLap: Timing | null;
  interval: string | null;
}

export interface LiveSnapshot {
  sessionKey: number;
  meetingKey: number;
  sessionName: string;
  sessionType: string;
  dateStart: string;
  dateEnd: string;
  year: number;
  positionCount: number;
  lastUpdate: string;
  positions: Position[];
  weather: {
    temperature: number | null;
    trackTemperature: number | null;
    humidity: number | null;
    windSpeed: number | null;
  } | null;
  flags: string[];
  messages: string[];
}