import { describe, expect, it } from "vitest";

import {
  circuitSchema,
  constructorSchema,
  constructorStandingSchema,
  driverSchema,
  driverStandingSchema,
  qualifyingResultSchema,
  raceResultSchema,
  raceSchema,
  seasonSchema,
  sprintResultSchema,
} from "@/domain";

const driver = {
  id: "max_verstappen",
  code: "VER",
  firstName: "Max",
  lastName: "Verstappen",
  nationality: "Dutch",
  dateOfBirth: "1997-09-30",
};

const constructor = {
  id: "red_bull",
  name: "Red Bull",
  nationality: "Austrian",
};

function without<T extends object>(value: T, key: keyof T) {
  const copy = { ...value } as Record<string, unknown>;
  delete copy[key as string];
  return copy;
}

describe("Season", () => {
  it("accepts the first championship season", () => {
    expect(seasonSchema.safeParse({ year: 1950 }).success).toBe(true);
  });

  it("rejects a season before 1950", () => {
    expect(seasonSchema.safeParse({ year: 1949 }).success).toBe(false);
  });

  it("rejects a non-integer year", () => {
    expect(seasonSchema.safeParse({ year: 2024.5 }).success).toBe(false);
  });
});

describe("Circuit", () => {
  it("accepts a circuit without locality", () => {
    expect(
      circuitSchema.safeParse({ id: "monza", name: "Monza", country: "Italy" })
        .success,
    ).toBe(true);
  });

  it("rejects a circuit without a country", () => {
    expect(
      circuitSchema.safeParse({ id: "monza", name: "Monza" }).success,
    ).toBe(false);
  });
});

describe("Driver", () => {
  it("accepts a driver with a three-letter code", () => {
    expect(driverSchema.safeParse(driver).success).toBe(true);
  });

  it("accepts an old driver without a code or birth date", () => {
    expect(
      driverSchema.safeParse({
        id: "fangio",
        firstName: "Juan Manuel",
        lastName: "Fangio",
      }).success,
    ).toBe(true);
  });

  it("rejects a code that is not three letters", () => {
    expect(
      driverSchema.safeParse({ ...driver, code: "VERSTAPPEN" }).success,
    ).toBe(false);
  });
});

describe("Constructor", () => {
  it("accepts a constructor without nationality", () => {
    expect(
      constructorSchema.safeParse({ id: "ferrari", name: "Ferrari" }).success,
    ).toBe(true);
  });
});

describe("Race", () => {
  const race = {
    season: 2023,
    round: 1,
    name: "Bahrain Grand Prix",
    circuit: {
      id: "bahrain",
      name: "Bahrain International Circuit",
      locality: "Sakhir",
      country: "Bahrain",
    },
    date: "2023-03-05",
    time: "15:00:00Z",
  };

  it("accepts a valid race", () => {
    expect(raceSchema.safeParse(race).success).toBe(true);
  });

  it("accepts a race without a start time", () => {
    expect(raceSchema.safeParse(without(race, "time")).success).toBe(true);
  });

  it("rejects an invalid date", () => {
    expect(raceSchema.safeParse({ ...race, date: "05/03/2023" }).success).toBe(
      false,
    );
  });

  it("rejects a round lower than one", () => {
    expect(raceSchema.safeParse({ ...race, round: 0 }).success).toBe(false);
  });
});

describe("RaceResult", () => {
  const winner = {
    position: 1,
    positionText: "1",
    driver,
    constructor,
    grid: 1,
    laps: 57,
    status: "Finished",
    points: 25,
    time: { time: "1:33:56.736", millis: 5636736 },
    fastestLap: null,
  };

  it("accepts a completed race result", () => {
    expect(raceResultSchema.safeParse(winner).success).toBe(true);
  });

  it("accepts decimal points and a fastest lap", () => {
    const sprint = {
      ...winner,
      points: 0.5,
      fastestLap: {
        rank: 1,
        lap: 51,
        time: { time: "1:20.235", millis: 80235 },
      },
    };
    expect(raceResultSchema.safeParse(sprint).success).toBe(true);
  });

  it("accepts a retired driver with no time or position", () => {
    const retired = {
      ...winner,
      position: null,
      positionText: "R",
      status: "Accident",
      points: 0,
      time: null,
      fastestLap: null,
    };
    expect(raceResultSchema.safeParse(retired).success).toBe(true);
  });

  it("rejects negative points", () => {
    expect(raceResultSchema.safeParse({ ...winner, points: -1 }).success).toBe(
      false,
    );
  });

  it("rejects a missing position text", () => {
    expect(
      raceResultSchema.safeParse(without(winner, "positionText")).success,
    ).toBe(false);
  });

  it("reuses the race result schema for sprints", () => {
    expect(sprintResultSchema.safeParse(winner).success).toBe(true);
  });
});

describe("QualifyingResult", () => {
  const qualifying = {
    position: 1,
    driver,
    constructor,
    q1: "1:30.123",
    q2: "1:29.876",
    q3: "1:29.456",
  };

  it("accepts a full qualifying result", () => {
    expect(qualifyingResultSchema.safeParse(qualifying).success).toBe(true);
  });

  it("accepts an old qualifying result without later sessions", () => {
    expect(
      qualifyingResultSchema.safeParse({ ...qualifying, q2: null, q3: null })
        .success,
    ).toBe(true);
  });

  it("rejects a qualifying result without a position", () => {
    expect(
      qualifyingResultSchema.safeParse(without(qualifying, "position")).success,
    ).toBe(false);
  });
});

describe("Optional session availability", () => {
  it("represents a weekend without a sprint as an empty list", () => {
    expect(sprintResultSchema.array().safeParse([]).success).toBe(true);
  });

  it("represents a season without qualifying as an empty list", () => {
    expect(qualifyingResultSchema.array().safeParse([]).success).toBe(true);
  });
});

describe("Standings", () => {
  it("accepts a driver standing with decimal points", () => {
    expect(
      driverStandingSchema.safeParse({
        position: 1,
        points: 575.5,
        wins: 19,
        driver,
        constructors: [constructor],
      }).success,
    ).toBe(true);
  });

  it("accepts a driver who raced for multiple constructors", () => {
    expect(
      driverStandingSchema.safeParse({
        position: 10,
        points: 12,
        wins: 0,
        driver,
        constructors: [constructor, { id: "mclaren", name: "McLaren" }],
      }).success,
    ).toBe(true);
  });

  it("accepts a constructor standing", () => {
    expect(
      constructorStandingSchema.safeParse({
        position: 1,
        points: 860,
        wins: 21,
        constructor,
      }).success,
    ).toBe(true);
  });

  it("accepts an unranked driver standing with a null position", () => {
    expect(
      driverStandingSchema.safeParse({
        position: null,
        points: 0,
        wins: 0,
        driver,
        constructors: [constructor],
      }).success,
    ).toBe(true);
  });

  it("accepts an unranked constructor standing with a null position", () => {
    expect(
      constructorStandingSchema.safeParse({
        position: null,
        points: 0,
        wins: 0,
        constructor,
      }).success,
    ).toBe(true);
  });

  it("rejects negative wins", () => {
    expect(
      constructorStandingSchema.safeParse({
        position: 1,
        points: 860,
        wins: -1,
        constructor,
      }).success,
    ).toBe(false);
  });
});
