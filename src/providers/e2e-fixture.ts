import type {
  CircuitHistory,
  ConstructorSeasonResult,
  ConstructorStanding,
  Driver,
  DriverCareer,
  DriverSeasonQualifying,
  DriverSeasonResult,
  DriverStanding,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";

import type { HistoricalProvider } from "./types";

const driver: Driver = {
  id: "max_verstappen",
  number: 1,
  code: "VER",
  firstName: "Max",
  lastName: "Verstappen",
  nationality: "Dutch",
  dateOfBirth: "1997-09-30",
  url: "https://en.wikipedia.org/wiki/Max_Verstappen",
};

const teammate: Driver = {
  id: "perez",
  number: 11,
  code: "PER",
  firstName: "Sergio",
  lastName: "Perez",
  nationality: "Mexican",
  dateOfBirth: "1990-01-26",
  url: "https://en.wikipedia.org/wiki/Sergio_P%C3%A9rez",
};

const constructor = {
  id: "red_bull",
  name: "Red Bull Racing",
  nationality: "Austrian",
  url: "https://en.wikipedia.org/wiki/Red_Bull_Racing",
};

const race: Race = {
  season: 2023,
  round: 1,
  name: "Bahrain Grand Prix",
  circuit: {
    id: "bahrain",
    name: "Bahrain International Circuit",
    locality: "Sakhir",
    country: "Bahrain",
    latitude: 26.0325,
    longitude: 50.5106,
  },
  date: "2023-03-05",
  time: "15:00:00Z",
};

const winner: RaceResult = {
  number: 1,
  position: 1,
  positionText: "1",
  driver,
  constructor,
  grid: 1,
  laps: 57,
  status: "Finished",
  points: 25,
  time: { time: "1:33:56.736", millis: 5_636_736 },
  fastestLap: null,
};

const second: RaceResult = {
  ...winner,
  number: 11,
  position: 2,
  positionText: "2",
  driver: teammate,
  grid: 2,
  points: 18,
  time: { time: "+11.987", millis: null },
};

const winnerQualifying: QualifyingResult = {
  number: 1,
  position: 1,
  driver,
  constructor,
  q1: "1:30.000",
  q2: null,
  q3: null,
};

const teammateQualifying: QualifyingResult = {
  ...winnerQualifying,
  number: 11,
  position: 2,
  driver: teammate,
  q1: "1:30.500",
};

const driverStanding: DriverStanding = {
  position: 1,
  points: 25,
  wins: 1,
  driver,
  constructors: [constructor],
};

const teammateStanding: DriverStanding = {
  position: 2,
  points: 18,
  wins: 0,
  driver: teammate,
  constructors: [constructor],
};

const constructorStanding: ConstructorStanding = {
  position: 1,
  points: 43,
  wins: 1,
  constructor,
};

const circuitHistory: CircuitHistory = {
  circuit: race.circuit,
  editions: [
    {
      race,
      winner,
      pole: winnerQualifying,
      fastestLap: winner,
    },
  ],
  totalEditions: 1,
  firstSeason: 2023,
  lastSeason: 2023,
  wins: {
    drivers: [{ driver, count: 1 }],
    constructors: [{ constructor, count: 1 }],
  },
  poles: {
    drivers: [{ driver, count: 1 }],
    constructors: [{ constructor, count: 1 }],
  },
};

const driverCareer: DriverCareer = {
  driver,
  seasons: [
    {
      season: 2023,
      races: 1,
      wins: 1,
      podiums: 1,
      poles: 1,
      fastestLaps: 0,
    },
  ],
  totalRaces: 1,
  totalWins: 1,
  totalPodiums: 1,
  totalPoles: 1,
  totalFastestLaps: 0,
  totalSeasons: 1,
  firstSeason: 2023,
  lastSeason: 2023,
};

export function createE2EFixtureProvider(): HistoricalProvider {
  const driverEntries: DriverSeasonResult[] = [{ race, result: winner }];
  const constructorEntries: ConstructorSeasonResult[] = [
    { race, results: [winner, second] },
  ];

  const driverProgression = {
    season: 2023,
    totalRounds: 1,
    drivers: [
      {
        driver,
        constructor,
        progression: [{ round: 1, position: 1, totalPoints: 25 }],
      },
      {
        driver: teammate,
        constructor,
        progression: [{ round: 1, position: 2, totalPoints: 18 }],
      },
    ],
    constructors: [
      {
        constructor,
        progression: [{ round: 1, position: 1, totalPoints: 43 }],
      },
    ],
  };

  return {
    async getSeasons() {
      return [{ year: 2023 }];
    },
    async getSchedule() {
      return [race];
    },
    async getRaceResults() {
      return [winner, second];
    },
    async getQualifyingResults() {
      return [];
    },
    async getSprintResults() {
      return [];
    },
    async getLapTimes() {
      return [];
    },
    async getPitStops() {
      return [];
    },
    async getDriverStandings() {
      return [driverStanding, teammateStanding];
    },
    async getConstructorStandings() {
      return [constructorStanding];
    },
    async getDriverSeasonResults(id) {
      return id === driver.id || id === teammate.id ? driverEntries : [];
    },
    async getDriverSeasonQualifying(id) {
      const qualifyingEntries: DriverSeasonQualifying[] =
        id === driver.id
          ? [{ race, result: winnerQualifying }]
          : id === teammate.id
            ? [{ race, result: teammateQualifying }]
            : [];
      return qualifyingEntries;
    },
    async getConstructorSeasonResults(id) {
      return id === constructor.id ? constructorEntries : [];
    },
    async getSeasonProgression() {
      return driverProgression;
    },
    async getCircuitHistory(id) {
      return id === race.circuit.id ? circuitHistory : null;
    },
    async getDriverCareer(id) {
      return id === driver.id ? driverCareer : null;
    },
  };
}
