import type {
  Constructor,
  ConstructorStanding,
  Driver,
  DriverStanding,
  FastestLap,
  QualifyingResult,
  Race,
  RaceResult,
  Season,
  Timing,
} from "@/domain";

import type {
  RawCircuit,
  RawConstructor,
  RawConstructorStanding,
  RawDriver,
  RawDriverStanding,
  RawFastestLap,
  RawQualifyingResult,
  RawRace,
  RawResult,
  RawSeason,
  RawTiming,
} from "./schemas";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INTEGER_PATTERN = /^-?\d+$/;

export class JolpicaMappingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JolpicaMappingError";
  }
}

function parseInteger(value: string, field: string): number {
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    throw new JolpicaMappingError(`Invalid integer for ${field}: "${value}"`);
  }
  return Number.parseInt(trimmed, 10);
}

function parsePositiveInteger(value: string, field: string): number {
  const parsed = parseInteger(value, field);
  if (parsed < 1) {
    throw new JolpicaMappingError(
      `Expected ${field} to be a positive integer, got ${parsed}`,
    );
  }
  return parsed;
}

function parseNonNegativeInteger(value: string, field: string): number {
  const parsed = parseInteger(value, field);
  if (parsed < 0) {
    throw new JolpicaMappingError(
      `Expected ${field} to be a non-negative integer, got ${parsed}`,
    );
  }
  return parsed;
}

function parseNonNegativeNumber(value: string, field: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new JolpicaMappingError(
      `Expected ${field} to be a non-negative number, got "${value}"`,
    );
  }
  return parsed;
}

function parseOptionalPositiveInteger(
  value: string | undefined,
): number | null {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  return parsed > 0 ? parsed : null;
}

function parseOptionalNonNegativeInteger(
  value: string | undefined,
): number | null {
  if (value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = Number.parseInt(trimmed, 10);
  return parsed >= 0 ? parsed : null;
}

function parseSeasonYear(value: string): number {
  const year = parseInteger(value, "season");
  if (year < 1950) {
    throw new JolpicaMappingError(
      `Expected season to be 1950 or later, got ${year}`,
    );
  }
  return year;
}

function emptyToNull(value: string | undefined): string | null {
  if (value === undefined || value.length === 0) {
    return null;
  }
  return value;
}

function mapTiming(raw: RawTiming | undefined): Timing | null {
  if (raw === undefined) {
    return null;
  }
  const time = emptyToNull(raw.time);
  if (time === null) {
    return null;
  }
  return {
    time,
    millis: parseOptionalNonNegativeInteger(raw.millis),
  };
}

function mapFastestLap(raw: RawFastestLap | undefined): FastestLap | null {
  if (raw === undefined) {
    return null;
  }
  return {
    rank: parseOptionalPositiveInteger(raw.rank),
    lap: parseOptionalPositiveInteger(raw.lap),
    time: mapTiming(raw.Time),
  };
}

function mapDriver(raw: RawDriver): Driver {
  return {
    id: raw.driverId,
    code: raw.code !== undefined && raw.code.length === 3 ? raw.code : null,
    firstName: raw.givenName,
    lastName: raw.familyName,
    nationality: emptyToNull(raw.nationality),
    dateOfBirth: emptyToNull(raw.dateOfBirth),
  };
}

function mapConstructor(raw: RawConstructor): Constructor {
  return {
    id: raw.constructorId,
    name: raw.name,
    nationality: emptyToNull(raw.nationality),
  };
}

function mapCircuit(raw: RawCircuit): Race["circuit"] {
  return {
    id: raw.circuitId,
    name: raw.circuitName,
    locality: raw.Location.locality,
    country: raw.Location.country,
  };
}

export function mapSeason(raw: RawSeason): Season {
  return { year: parseSeasonYear(raw.season) };
}

export function mapRace(raw: RawRace): Race {
  if (!ISO_DATE_PATTERN.test(raw.date)) {
    throw new JolpicaMappingError(`Invalid race date: "${raw.date}"`);
  }

  return {
    season: parseSeasonYear(raw.season),
    round: parsePositiveInteger(raw.round, "round"),
    name: raw.raceName,
    circuit: mapCircuit(raw.Circuit),
    date: raw.date,
    time: emptyToNull(raw.time),
  };
}

export function mapRaceResult(raw: RawResult): RaceResult {
  return {
    position: parsePositiveInteger(raw.position, "position"),
    positionText: raw.positionText,
    driver: mapDriver(raw.Driver),
    constructor: mapConstructor(raw.Constructor),
    grid: parseOptionalNonNegativeInteger(raw.grid),
    laps: parseOptionalNonNegativeInteger(raw.laps),
    status: emptyToNull(raw.status) ?? "Unknown",
    points: parseNonNegativeNumber(raw.points, "points"),
    time: mapTiming(raw.Time),
    fastestLap: mapFastestLap(raw.FastestLap),
  };
}

export function mapQualifyingResult(
  raw: RawQualifyingResult,
  index: number,
): QualifyingResult {
  if (!Number.isInteger(index) || index < 0) {
    throw new JolpicaMappingError(
      `Expected a non-negative index, got ${String(index)}`,
    );
  }

  return {
    position: parseOptionalPositiveInteger(raw.position) ?? index + 1,
    driver: mapDriver(raw.Driver),
    constructor: mapConstructor(raw.Constructor),
    q1: emptyToNull(raw.Q1),
    q2: emptyToNull(raw.Q2),
    q3: emptyToNull(raw.Q3),
  };
}

export function mapDriverStanding(raw: RawDriverStanding): DriverStanding {
  return {
    position:
      raw.position === undefined
        ? null
        : parsePositiveInteger(raw.position, "position"),
    points: parseNonNegativeNumber(raw.points, "points"),
    wins: parseNonNegativeInteger(raw.wins, "wins"),
    driver: mapDriver(raw.Driver),
    constructors: raw.Constructors.map(mapConstructor),
  };
}

export function mapConstructorStanding(
  raw: RawConstructorStanding,
): ConstructorStanding {
  return {
    position:
      raw.position === undefined
        ? null
        : parsePositiveInteger(raw.position, "position"),
    points: parseNonNegativeNumber(raw.points, "points"),
    wins: parseNonNegativeInteger(raw.wins, "wins"),
    constructor: mapConstructor(raw.Constructor),
  };
}
