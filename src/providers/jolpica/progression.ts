import type {
  Constructor,
  ConstructorChampionshipProgression,
  Driver,
  DriverChampionshipProgression,
  RaceResult,
} from "@/domain";

export interface ProgressionRound {
  round: number;
  results: readonly RaceResult[];
}

interface DriverEntry {
  driver: Driver;
  constructor: Constructor;
  firstRound: number;
  pointsByRound: Map<number, number>;
}

interface ConstructorEntry {
  constructor: Constructor;
  firstRound: number;
  pointsByRound: Map<number, number>;
}

function addPoints(
  pointsByRound: Map<number, number>,
  round: number,
  points: number,
): void {
  pointsByRound.set(round, (pointsByRound.get(round) ?? 0) + points);
}

function cumulativePoints(
  firstRound: number,
  lastRound: number,
  pointsByRound: Map<number, number>,
): DriverChampionshipProgression["progression"] {
  let total = 0;
  const progression: DriverChampionshipProgression["progression"] = [];

  for (let round = firstRound; round <= lastRound; round += 1) {
    total += pointsByRound.get(round) ?? 0;
    progression.push({ round, position: null, totalPoints: total });
  }

  return progression;
}

export function compareProgression(
  a: { progression: readonly { totalPoints: number }[] },
  b: { progression: readonly { totalPoints: number }[] },
): number {
  const aLast = a.progression[a.progression.length - 1]?.totalPoints ?? 0;
  const bLast = b.progression[b.progression.length - 1]?.totalPoints ?? 0;
  return bLast - aLast;
}

export function buildProgression(rounds: readonly ProgressionRound[]): {
  drivers: DriverChampionshipProgression[];
  constructors: ConstructorChampionshipProgression[];
} {
  const drivers = new Map<string, DriverEntry>();
  const constructors = new Map<string, ConstructorEntry>();
  let lastRound = 0;

  for (const { round, results } of rounds) {
    if (results.length === 0) {
      continue;
    }

    lastRound = Math.max(lastRound, round);

    for (const result of results) {
      const driverEntry = drivers.get(result.driver.id) ?? {
        driver: result.driver,
        constructor: result.constructor,
        firstRound: round,
        pointsByRound: new Map<number, number>(),
      };
      driverEntry.constructor = result.constructor;
      addPoints(driverEntry.pointsByRound, round, result.points);
      drivers.set(result.driver.id, driverEntry);

      const constructorEntry = constructors.get(result.constructor.id) ?? {
        constructor: result.constructor,
        firstRound: round,
        pointsByRound: new Map<number, number>(),
      };
      addPoints(constructorEntry.pointsByRound, round, result.points);
      constructors.set(result.constructor.id, constructorEntry);
    }
  }

  return {
    drivers: [...drivers.values()]
      .map((entry) => ({
        driver: entry.driver,
        constructor: entry.constructor,
        progression: cumulativePoints(
          entry.firstRound,
          lastRound,
          entry.pointsByRound,
        ),
      }))
      .sort(
        (a, b) =>
          compareProgression(a, b) || a.driver.id.localeCompare(b.driver.id),
      ),
    constructors: [...constructors.values()]
      .map((entry) => ({
        constructor: entry.constructor,
        progression: cumulativePoints(
          entry.firstRound,
          lastRound,
          entry.pointsByRound,
        ),
      }))
      .sort(
        (a, b) =>
          compareProgression(a, b) ||
          a.constructor.id.localeCompare(b.constructor.id),
      ),
  };
}
