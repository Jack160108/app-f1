import type {
  ConstructorStanding,
  DriverStanding,
  LiveSnapshot,
  QualifyingResult,
  Race,
  RaceResult,
  Season,
  SprintResult,
} from "@/domain";

export interface HistoricalProvider {
  getSeasons(): Promise<Season[]>;
  getSchedule(season: number): Promise<Race[]>;
  getRaceResults(season: number, round: number): Promise<RaceResult[]>;
  getQualifyingResults(
    season: number,
    round: number,
  ): Promise<QualifyingResult[]>;
  getSprintResults(season: number, round: number): Promise<SprintResult[]>;
  getDriverStandings(season: number, round?: number): Promise<DriverStanding[]>;
  getConstructorStandings(
    season: number,
    round?: number,
  ): Promise<ConstructorStanding[]>;
}

export interface LiveSession {
  sessionKey: number;
  meetingKey: number;
  sessionName: string;
  sessionType: string;
  year: number;
  status: "not_started" | "in_progress" | "completed" | "cancelled";
  action: string;
}

export interface LiveProvider {
  getCurrentSession(): Promise<LiveSession | null>;
  subscribe(
    sessionKey: number,
    onUpdate: (s: LiveSnapshot) => void,
  ): () => void; // returns unsubscribe function
  replaySession(
    sessionKey: number,
    onUpdate: (s: LiveSnapshot) => void,
  ): () => void;
}
