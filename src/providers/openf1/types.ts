export interface OpenF1RaceSession {
  sessionKey: number;
  meetingKey: number;
  year: number;
  name: string;
  type: string;
  location: string | null;
  country: string | null;
  circuit: string | null;
  dateStart: string;
  dateEnd: string;
}

export interface OpenF1Driver {
  driverNumber: number;
  code: string | null;
  name: string;
  team: string | null;
  teamColour: string | null;
  countryCode: string | null;
  headshotUrl: string | null;
}

export interface OpenF1Stint {
  driverNumber: number;
  stintNumber: number;
  lapStart: number;
  lapEnd: number | null;
  compound: string | null;
  tyreAgeAtStart: number | null;
}

export interface OpenF1PitStop {
  driverNumber: number;
  lap: number;
  date: string;
  duration: number | null;
  laneDuration: number | null;
  stopDuration: number | null;
}

export interface OpenF1Weather {
  date: string;
  airTemperature: number | null;
  trackTemperature: number | null;
  humidity: number | null;
  pressure: number | null;
  rainfall: number | null;
  windDirection: number | null;
  windSpeed: number | null;
}

export interface OpenF1RaceControlMessage {
  date: string;
  lap: number | null;
  category: string;
  flag: string | null;
  scope: string | null;
  driverNumber: number | null;
  message: string;
}

export interface OpenF1TeamRadio {
  date: string;
  driverNumber: number;
  recordingUrl: string;
}

export interface OpenF1SessionResult {
  position: number | null;
  driverNumber: number;
  laps: number | null;
  points: number | null;
  dnf: boolean;
  dns: boolean;
  dsq: boolean;
  duration: number | null;
  gapToLeader: number | string | null;
}

export interface OpenF1Overtake {
  date: string;
  overtakingDriverNumber: number;
  overtakenDriverNumber: number;
  position: number;
}

export interface OpenF1Lap {
  driverNumber: number;
  lapNumber: number;
  dateStart: string | null;
  lapDuration: number | null;
  sector1: number | null;
  sector2: number | null;
  sector3: number | null;
  i1Speed: number | null;
  i2Speed: number | null;
  speedTrap: number | null;
  isPitOutLap: boolean;
}

export interface OpenF1Interval {
  date: string;
  driverNumber: number;
  gapToLeader: number | string | null;
  interval: number | string | null;
}

export interface OpenF1Position {
  date: string;
  driverNumber: number;
  position: number;
}

export interface RaceExtras {
  session: OpenF1RaceSession;
  drivers: OpenF1Driver[];
  stints: OpenF1Stint[];
  pitStops: OpenF1PitStop[];
  weather: OpenF1Weather[];
  raceControl: OpenF1RaceControlMessage[];
  teamRadio: OpenF1TeamRadio[];
  results: OpenF1SessionResult[];
  overtakes: OpenF1Overtake[];
  laps: OpenF1Lap[];
  intervals: OpenF1Interval[];
  positions: OpenF1Position[];
}
