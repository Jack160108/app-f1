import type {
  Circuit,
  CircuitConstructorRecord,
  CircuitDriverRecord,
  CircuitEdition,
  CircuitHistory,
  Constructor,
  Driver,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";

export const RECENT_CIRCUIT_EDITIONS = 5;
export const CIRCUIT_RECORD_LIMIT = 5;

export interface CircuitWinner {
  race: Race;
  result: RaceResult;
}

export interface CircuitPole {
  race: Race;
  result: QualifyingResult;
}

export interface CircuitHistoryInput {
  circuit: Circuit;
  winners: ReadonlyArray<CircuitWinner>;
  poles: ReadonlyArray<CircuitPole>;
  recentResults: ReadonlyMap<string, ReadonlyArray<RaceResult>>;
}

interface CircuitRecordEntry {
  result: {
    driver: Driver;
    constructor: Constructor;
  };
}

export function circuitEditionKey(race: Race): string {
  return `${race.season}:${race.round}`;
}

function compareRacesDescending(left: Race, right: Race): number {
  return right.season - left.season || right.round - left.round;
}

export function rankDrivers(
  entries: ReadonlyArray<CircuitRecordEntry>,
): CircuitDriverRecord[] {
  const byDriver = new Map<string, CircuitDriverRecord>();

  for (const entry of entries) {
    const current = byDriver.get(entry.result.driver.id);
    if (current === undefined) {
      byDriver.set(entry.result.driver.id, {
        driver: entry.result.driver,
        count: 1,
      });
    } else {
      current.count += 1;
    }
  }

  return [...byDriver.values()]
    .sort(
      (left, right) =>
        right.count - left.count ||
        left.driver.lastName.localeCompare(right.driver.lastName) ||
        left.driver.firstName.localeCompare(right.driver.firstName) ||
        left.driver.id.localeCompare(right.driver.id),
    )
    .slice(0, CIRCUIT_RECORD_LIMIT);
}

export function rankConstructors(
  entries: ReadonlyArray<CircuitRecordEntry>,
): CircuitConstructorRecord[] {
  const byConstructor = new Map<string, CircuitConstructorRecord>();

  for (const entry of entries) {
    const current = byConstructor.get(entry.result.constructor.id);
    if (current === undefined) {
      byConstructor.set(entry.result.constructor.id, {
        constructor: entry.result.constructor,
        count: 1,
      });
    } else {
      current.count += 1;
    }
  }

  return [...byConstructor.values()]
    .sort(
      (left, right) =>
        right.count - left.count ||
        left.constructor.name.localeCompare(right.constructor.name) ||
        left.constructor.id.localeCompare(right.constructor.id),
    )
    .slice(0, CIRCUIT_RECORD_LIMIT);
}

function findFastestLap(
  results: ReadonlyArray<RaceResult> | undefined,
): RaceResult | null {
  return results?.find((result) => result.fastestLap?.rank === 1) ?? null;
}

export function buildCircuitHistory({
  circuit,
  winners,
  poles,
  recentResults,
}: CircuitHistoryInput): CircuitHistory {
  const sortedWinners = [...winners].sort((left, right) =>
    compareRacesDescending(left.race, right.race),
  );
  const sortedPoles = [...poles].sort((left, right) =>
    compareRacesDescending(left.race, right.race),
  );
  const poleByEdition = new Map(
    sortedPoles.map((entry) => [circuitEditionKey(entry.race), entry.result]),
  );

  const editions: CircuitEdition[] = sortedWinners
    .slice(0, RECENT_CIRCUIT_EDITIONS)
    .map(({ race, result }) => ({
      race,
      winner: result,
      pole: poleByEdition.get(circuitEditionKey(race)) ?? null,
      fastestLap: findFastestLap(recentResults.get(circuitEditionKey(race))),
    }));

  const seasons = [...sortedWinners, ...sortedPoles].map(
    (entry) => entry.race.season,
  );

  return {
    circuit,
    editions,
    totalEditions: sortedWinners.length,
    firstSeason: seasons.length > 0 ? Math.min(...seasons) : null,
    lastSeason: seasons.length > 0 ? Math.max(...seasons) : null,
    wins: {
      drivers: rankDrivers(sortedWinners),
      constructors: rankConstructors(sortedWinners),
    },
    poles: {
      drivers: rankDrivers(sortedPoles),
      constructors: rankConstructors(sortedPoles),
    },
  };
}
