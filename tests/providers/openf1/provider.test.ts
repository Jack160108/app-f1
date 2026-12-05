import { describe, expect, it } from "vitest";

import { createMemoryCache } from "@/lib/cache";
import type { OpenF1Client } from "@/providers/openf1/client";
import { createOpenF1ExtrasProvider } from "@/providers/openf1/provider";
import {
  openF1DriverSchema,
  openF1IntervalSchema,
  openF1LapSchema,
  openF1OvertakeSchema,
  openF1PitSchema,
  openF1PositionSchema,
  openF1RaceControlSchema,
  openF1SessionResultSchema,
  openF1SessionSchema,
  openF1StintSchema,
  openF1TeamRadioSchema,
  openF1WeatherSchema,
} from "@/providers/openf1/schemas";

import { loadFixture } from "../../helpers/http";

function createFixtureClient(): {
  client: OpenF1Client;
  calls: Record<string, number>;
} {
  const calls: Record<string, number> = {};
  const count = (name: string): void => {
    calls[name] = (calls[name] ?? 0) + 1;
  };

  const sessions = openF1SessionSchema
    .array()
    .parse(loadFixture("openf1", "sessions-2024-race.json"));
  const drivers = openF1DriverSchema
    .array()
    .parse(loadFixture("openf1", "drivers-9515.json"));
  const stints = openF1StintSchema
    .array()
    .parse(loadFixture("openf1", "stints-9515.json"));
  const pit = openF1PitSchema
    .array()
    .parse(loadFixture("openf1", "pit-9515.json"));
  const weather = openF1WeatherSchema
    .array()
    .parse(loadFixture("openf1", "weather-9515.json"));
  const raceControl = openF1RaceControlSchema
    .array()
    .parse(loadFixture("openf1", "race-control-9515.json"));
  const teamRadio = openF1TeamRadioSchema
    .array()
    .parse(loadFixture("openf1", "team-radio-9515.json"));
  const results = openF1SessionResultSchema
    .array()
    .parse(loadFixture("openf1", "session-result-9515.json"));
  const overtakes = openF1OvertakeSchema
    .array()
    .parse(loadFixture("openf1", "overtakes-9515.json"));
  const laps = openF1LapSchema
    .array()
    .parse(loadFixture("openf1", "laps-9515.json"));
  const intervals = openF1IntervalSchema
    .array()
    .parse(loadFixture("openf1", "intervals-9515.json"));
  const positions = openF1PositionSchema
    .array()
    .parse(loadFixture("openf1", "position-9515.json"));

  return {
    calls,
    client: {
      async getSessions() {
        count("sessions");
        return sessions;
      },
      async getDrivers() {
        count("drivers");
        return drivers;
      },
      async getStints() {
        count("stints");
        return stints;
      },
      async getPitStops() {
        count("pit");
        return pit;
      },
      async getWeather() {
        count("weather");
        return weather;
      },
      async getRaceControl() {
        count("raceControl");
        return raceControl;
      },
      async getTeamRadio() {
        count("teamRadio");
        return teamRadio;
      },
      async getSessionResult() {
        count("results");
        return results;
      },
      async getOvertakes() {
        count("overtakes");
        return overtakes;
      },
      async getLaps() {
        count("laps");
        return laps;
      },
      async getIntervals() {
        count("intervals");
        return intervals;
      },
      async getPositions() {
        count("positions");
        return positions;
      },
    },
  };
}

describe("OpenF1 extras provider", () => {
  it("builds extras for a season race", async () => {
    const { client } = createFixtureClient();
    const provider = createOpenF1ExtrasProvider({ client });

    const extras = await provider.getRaceExtras(2024, "2024-05-19");
    expect(extras).not.toBeNull();
    if (!extras) {
      throw new Error("extras missing");
    }

    expect(extras.session.sessionKey).toBe(9515);
    expect(extras.drivers).toHaveLength(20);
    expect(extras.stints.length).toBeGreaterThan(0);
    expect(extras.pitStops.length).toBeGreaterThan(0);
    expect(extras.weather.length).toBeGreaterThan(0);
    expect(extras.raceControl.length).toBeGreaterThan(0);
    expect(extras.teamRadio.length).toBeGreaterThan(0);
    expect(extras.results).toHaveLength(20);
    expect(extras.overtakes.length).toBeGreaterThan(0);
    expect(extras.laps.length).toBeGreaterThan(0);
    expect(extras.intervals.length).toBeGreaterThan(0);
    expect(extras.positions.length).toBeGreaterThan(0);
    expect(extras.drivers[0]?.headshotUrl).not.toBeNull();
  });

  it("returns null when no race matches the date", async () => {
    const { client } = createFixtureClient();
    const provider = createOpenF1ExtrasProvider({ client });

    await expect(
      provider.getRaceExtras(2024, "2024-12-31"),
    ).resolves.toBeNull();
  });

  it("caches the result", async () => {
    const { client, calls } = createFixtureClient();
    const provider = createOpenF1ExtrasProvider({
      client,
      cache: createMemoryCache(),
    });

    await provider.getRaceExtras(2024, "2024-05-19");
    await provider.getRaceExtras(2024, "2024-05-19");

    expect(calls.sessions).toBe(1);
    expect(calls.drivers).toBe(1);
    expect(calls.results).toBe(1);
  });
});
