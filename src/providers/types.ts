import type {
  ConstructorStanding,
  DriverStanding,
  LiveSession,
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

export interface LiveProvider {
  getCurrentSession(): Promise<LiveSession | null>;
  subscribe(
    sessionKey: number,
    onUpdate: (snapshot: LiveSnapshot) => void,
  ): () => void;
  replaySession(
    sessionKey: number,
    onUpdate: (snapshot: LiveSnapshot) => void,
  ): () => void;
}
