import type {
  Driver,
  DriverCareer,
  DriverCareerSeason,
  QualifyingResult,
  Race,
  RaceResult,
} from "@/domain";

export interface CareerRaceEntry {
  race: Race;
  result: RaceResult;
}

export interface CareerPoleEntry {
  race: Race;
  result: QualifyingResult;
}

interface MutableCareerSeason {
  season: number;
  races: number;
  wins: number;
  podiums: number;
  poles: number;
  fastestLaps: number;
}

export function buildDriverCareer(
  driver: Driver,
  results: ReadonlyArray<CareerRaceEntry>,
  poles: ReadonlyArray<CareerPoleEntry>,
): DriverCareer {
  const bySeason = new Map<number, MutableCareerSeason>();

  function seasonEntry(season: number): MutableCareerSeason {
    const existing = bySeason.get(season);
    if (existing !== undefined) {
      return existing;
    }
    const created: MutableCareerSeason = {
      season,
      races: 0,
      wins: 0,
      podiums: 0,
      poles: 0,
      fastestLaps: 0,
    };
    bySeason.set(season, created);
    return created;
  }

  for (const { race, result } of results) {
    const season = seasonEntry(race.season);
    season.races += 1;
    if (result.position === 1) {
      season.wins += 1;
    }
    if (result.position !== null && result.position <= 3) {
      season.podiums += 1;
    }
    if (result.fastestLap?.rank === 1) {
      season.fastestLaps += 1;
    }
  }

  for (const { race, result } of poles) {
    if (result.position !== 1) {
      continue;
    }
    seasonEntry(race.season).poles += 1;
  }

  const seasons: DriverCareerSeason[] = [...bySeason.values()].sort(
    (left, right) => right.season - left.season,
  );

  const totals = seasons.reduce(
    (accumulator, season) => ({
      races: accumulator.races + season.races,
      wins: accumulator.wins + season.wins,
      podiums: accumulator.podiums + season.podiums,
      poles: accumulator.poles + season.poles,
      fastestLaps: accumulator.fastestLaps + season.fastestLaps,
    }),
    { races: 0, wins: 0, podiums: 0, poles: 0, fastestLaps: 0 },
  );

  const years = seasons.map((season) => season.season);

  return {
    driver,
    seasons,
    totalRaces: totals.races,
    totalWins: totals.wins,
    totalPodiums: totals.podiums,
    totalPoles: totals.poles,
    totalFastestLaps: totals.fastestLaps,
    totalSeasons: seasons.length,
    firstSeason: years.length > 0 ? Math.min(...years) : null,
    lastSeason: years.length > 0 ? Math.max(...years) : null,
  };
}
