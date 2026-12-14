import type {
  ChampionshipProgression,
  CircuitHistory,
  ConstructorSeasonResult,
  ConstructorStanding,
  DriverCareer,
  DriverSeasonQualifying,
  DriverSeasonResult,
  DriverStanding,
  LapTimeEntry,
  LiveSession,
  LiveSnapshot,
  PitStop,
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
  getLapTimes(season: number, round: number): Promise<LapTimeEntry[]>;
  getPitStops(season: number, round: number): Promise<PitStop[]>;
  getDriverStandings(season: number, round?: number): Promise<DriverStanding[]>;
  getConstructorStandings(
    season: number,
    round?: number,
  ): Promise<ConstructorStanding[]>;
  getDriverSeasonResults(
    driverId: string,
    season: number,
  ): Promise<DriverSeasonResult[]>;
  getDriverSeasonQualifying(
    driverId: string,
    season: number,
  ): Promise<DriverSeasonQualifying[]>;
  getConstructorSeasonResults(
    constructorId: string,
    season: number,
  ): Promise<ConstructorSeasonResult[]>;
  getSeasonProgression(season: number): Promise<ChampionshipProgression>;
  getCircuitHistory(circuitId: string): Promise<CircuitHistory | null>;
  getDriverCareer(driverId: string): Promise<DriverCareer | null>;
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
