import { describe, expect, it } from "vitest";

import {
  mapDriver,
  mapInterval,
  mapLap,
  mapOvertake,
  mapPitStop,
  mapPosition,
  mapRaceControl,
  mapSession,
  mapSessionResult,
  mapStint,
  mapTeamRadio,
  mapWeather,
} from "@/providers/openf1/mapper";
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

describe("OpenF1 mapper", () => {
  it("maps a race session", () => {
    const sessions = openF1SessionSchema
      .array()
      .parse(loadFixture("openf1", "sessions-2024-race.json"));
    const session = sessions.find((item) => item.session_key === 9515);

    expect(session).toBeDefined();
    if (!session) {
      throw new Error("session fixture missing");
    }

    expect(mapSession(session)).toMatchObject({
      sessionKey: 9515,
      meetingKey: 1235,
      year: 2024,
      name: "Race",
      type: "Race",
      location: "Imola",
      country: "Italy",
    });
  });

  it("maps drivers and stints", () => {
    const drivers = openF1DriverSchema
      .array()
      .parse(loadFixture("openf1", "drivers-9515.json"));
    const stints = openF1StintSchema
      .array()
      .parse(loadFixture("openf1", "stints-9515.json"));

    const driver = drivers.find((item) => item.driver_number === 1);
    expect(driver).toBeDefined();
    if (!driver) {
      throw new Error("driver fixture missing");
    }

    expect(mapDriver(driver)).toEqual({
      driverNumber: 1,
      code: "VER",
      name: "Max VERSTAPPEN",
      team: "Red Bull Racing",
      teamColour: "3671C6",
      countryCode: "NED",
      headshotUrl:
        "https://media.formula1.com/d_driver_fallback_image.png/content/dam/fom-website/drivers/M/MAXVER01_Max_Verstappen/maxver01.png.transform/1col/image.png",
    });

    const firstStint = stints.find((item) => item.driver_number === 1);
    expect(firstStint).toBeDefined();
    if (!firstStint) {
      throw new Error("stint fixture missing");
    }

    expect(mapStint(firstStint)).toMatchObject({
      driverNumber: 1,
      stintNumber: 1,
      compound: expect.any(String),
    });
  });

  it("maps pit stops, weather and race control", () => {
    const pits = openF1PitSchema
      .array()
      .parse(loadFixture("openf1", "pit-9515.json"));
    const weather = openF1WeatherSchema
      .array()
      .parse(loadFixture("openf1", "weather-9515.json"));
    const raceControl = openF1RaceControlSchema
      .array()
      .parse(loadFixture("openf1", "race-control-9515.json"));

    expect(mapPitStop(pits[0])).toMatchObject({
      driverNumber: expect.any(Number),
      lap: expect.any(Number),
    });
    expect(mapWeather(weather[0])).toMatchObject({
      airTemperature: expect.any(Number),
      trackTemperature: expect.any(Number),
    });
    expect(mapRaceControl(raceControl[0])).toMatchObject({
      category: "Flag",
      flag: "GREEN",
      scope: "Track",
      message: expect.stringContaining("GREEN LIGHT"),
    });
  });

  it("maps laps, intervals and positions", () => {
    const laps = openF1LapSchema
      .array()
      .parse(loadFixture("openf1", "laps-9515.json"));
    const intervals = openF1IntervalSchema
      .array()
      .parse(loadFixture("openf1", "intervals-9515.json"));
    const positions = openF1PositionSchema
      .array()
      .parse(loadFixture("openf1", "position-9515.json"));

    expect(mapLap(laps[0])).toMatchObject({
      driverNumber: 1,
      lapNumber: 58,
      lapDuration: 80.513,
    });
    expect(mapInterval(intervals[0])).toMatchObject({
      driverNumber: expect.any(Number),
      interval: expect.anything(),
    });
    expect(mapPosition(positions[0])).toEqual({
      date: expect.any(String),
      driverNumber: expect.any(Number),
      position: expect.any(Number),
    });
  });

  it("maps radio, results and overtakes", () => {
    const radio = openF1TeamRadioSchema
      .array()
      .parse(loadFixture("openf1", "team-radio-9515.json"));
    const results = openF1SessionResultSchema
      .array()
      .parse(loadFixture("openf1", "session-result-9515.json"));
    const overtakes = openF1OvertakeSchema
      .array()
      .parse(loadFixture("openf1", "overtakes-9515.json"));

    expect(mapTeamRadio(radio[0])).toMatchObject({
      driverNumber: expect.any(Number),
      recordingUrl: expect.stringContaining("http"),
    });
    expect(mapSessionResult(results[0])).toMatchObject({
      position: 1,
      driverNumber: 1,
      laps: 63,
      points: 25,
      dnf: false,
    });
    expect(mapOvertake(overtakes[0])).toMatchObject({
      overtakingDriverNumber: expect.any(Number),
      overtakenDriverNumber: expect.any(Number),
      position: expect.any(Number),
    });
  });
});
