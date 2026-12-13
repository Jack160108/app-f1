import type {
  Driver,
  DriverSeasonQualifying,
  DriverSeasonResult,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";

export type ComparisonSide = "left" | "right";

export interface ComparisonDriverData {
  driver: Driver;
  results: readonly DriverSeasonResult[];
  qualifying: readonly DriverSeasonQualifying[];
}

export interface ComparisonDriverStats {
  driver: Driver;
  starts: number;
  points: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
  retirements: number;
}

export interface ComparisonHeadToHead {
  left: number;
  right: number;
  compared: number;
}

export interface ComparisonRound {
  round: number;
  race: Race;
  leftRace: RaceResult | null;
  rightRace: RaceResult | null;
  leftQualifying: QualifyingResult | null;
  rightQualifying: QualifyingResult | null;
  raceWinner: ComparisonSide | null;
  qualifyingWinner: ComparisonSide | null;
}

export interface DriverComparison {
  left: ComparisonDriverStats;
  right: ComparisonDriverStats;
  race: ComparisonHeadToHead;
  qualifying: ComparisonHeadToHead;
  rounds: ComparisonRound[];
}

function isClassified(result: RaceResult): boolean {
  return /^\d+$/.test(result.positionText.trim());
}

function isRetirement(result: RaceResult): boolean {
  return (
    result.positionText.trim().toUpperCase() === "R" ||
    result.status.trim().toLowerCase() === "retired"
  );
}

function comparePositions(
  left: number | null,
  right: number | null,
): ComparisonSide | null {
  if (left === null || right === null || left === right) {
    return null;
  }
  return left < right ? "left" : "right";
}

function statsFor({
  driver,
  results,
  qualifying,
}: ComparisonDriverData): ComparisonDriverStats {
  const classified = results.filter((entry) => isClassified(entry.result));

  return {
    driver,
    starts: results.length,
    points: results.reduce((total, entry) => total + entry.result.points, 0),
    wins: classified.filter((entry) => entry.result.position === 1).length,
    podiums: classified.filter(
      (entry) =>
        entry.result.position !== null && entry.result.position <= 3,
    ).length,
    poles: qualifying.filter((entry) => entry.result.position === 1).length,
    fastestLaps: results.filter(
      (entry) => entry.result.fastestLap?.rank === 1,
    ).length,
    retirements: results.filter((entry) => isRetirement(entry.result)).length,
  };
}

interface HeadToHeadSample {
  winner: ComparisonSide | null;
  compared: boolean;
}

function recordHeadToHead(
  samples: readonly HeadToHeadSample[],
): ComparisonHeadToHead {
  let left = 0;
  let right = 0;
  let compared = 0;

  for (const sample of samples) {
    if (!sample.compared) {
      continue;
    }
    compared += 1;
    if (sample.winner === "left") {
      left += 1;
    } else if (sample.winner === "right") {
      right += 1;
    }
  }

  return { left, right, compared };
}

export function compareDrivers(
  left: ComparisonDriverData,
  right: ComparisonDriverData,
): DriverComparison {
  const leftResults = new Map(
    left.results.map((entry) => [entry.race.round, entry] as const),
  );
  const rightResults = new Map(
    right.results.map((entry) => [entry.race.round, entry] as const),
  );
  const leftQualifying = new Map(
    left.qualifying.map((entry) => [entry.race.round, entry] as const),
  );
  const rightQualifying = new Map(
    right.qualifying.map((entry) => [entry.race.round, entry] as const),
  );

  const rounds = [
    ...new Set([
      ...leftResults.keys(),
      ...rightResults.keys(),
      ...leftQualifying.keys(),
      ...rightQualifying.keys(),
    ]),
  ].sort((a, b) => a - b);

  const raceSamples: HeadToHeadSample[] = [];
  const qualifyingSamples: HeadToHeadSample[] = [];
  const comparedRounds: ComparisonRound[] = [];

  for (const round of rounds) {
    const leftRace = leftResults.get(round)?.result ?? null;
    const rightRace = rightResults.get(round)?.result ?? null;
    const leftQuali = leftQualifying.get(round)?.result ?? null;
    const rightQuali = rightQualifying.get(round)?.result ?? null;

    const race =
      leftResults.get(round)?.race ??
      rightResults.get(round)?.race ??
      leftQualifying.get(round)?.race ??
      rightQualifying.get(round)?.race;

    if (race === undefined) {
      continue;
    }

    const raceWinner =
      leftRace !== null &&
      rightRace !== null &&
      isClassified(leftRace) &&
      isClassified(rightRace)
        ? comparePositions(leftRace.position, rightRace.position)
        : null;
    const qualifyingWinner =
      leftQuali !== null && rightQuali !== null
        ? comparePositions(leftQuali.position, rightQuali.position)
        : null;

    raceSamples.push({
      winner: raceWinner,
      compared:
        leftRace !== null &&
        rightRace !== null &&
        isClassified(leftRace) &&
        isClassified(rightRace),
    });
    qualifyingSamples.push({
      winner: qualifyingWinner,
      compared: leftQuali !== null && rightQuali !== null,
    });
    comparedRounds.push({
      round,
      race,
      leftRace,
      rightRace,
      leftQualifying: leftQuali,
      rightQualifying: rightQuali,
      raceWinner,
      qualifyingWinner,
    });
  }

  return {
    left: statsFor(left),
    right: statsFor(right),
    race: recordHeadToHead(raceSamples),
    qualifying: recordHeadToHead(qualifyingSamples),
    rounds: comparedRounds,
  };
}
