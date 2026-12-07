import { describe, expect, it } from "vitest";

import {
  formatCircuitLocation,
  formatCountry,
  formatDriverName,
  formatNationality,
  formatPoints,
  formatRaceDate,
  formatRaceStatus,
  formatSessionKind,
  formatSessionName,
} from "@/lib/format";

describe("formatRaceDate", () => {
  it("formats an ISO date in Italian", () => {
    expect(formatRaceDate("2023-03-05")).toBe("dom 5 mar 2023");
  });

  it("keeps the date stable across time zones", () => {
    expect(formatRaceDate("1950-05-13")).toBe("sab 13 mag 1950");
  });

  it("returns the input when the date is invalid", () => {
    expect(formatRaceDate("not-a-date")).toBe("not-a-date");
  });

  it("formats dates in English when requested", () => {
    expect(formatRaceDate("2023-03-05", "en")).toBe("Sun, 5 Mar 2023");
  });
});

describe("formatCircuitLocation", () => {
  it("joins locality and country in Italian", () => {
    expect(
      formatCircuitLocation({
        id: "bahrain",
        name: "Bahrain International Circuit",
        locality: "Sakhir",
        country: "Bahrain",
      }),
    ).toBe("Sakhir, Bahrein");
  });

  it("keeps the country in English when requested", () => {
    expect(
      formatCircuitLocation(
        {
          id: "bahrain",
          name: "Bahrain International Circuit",
          locality: "Sakhir",
          country: "Bahrain",
        },
        "en",
      ),
    ).toBe("Sakhir, Bahrain");
  });

  it("falls back to the localized country when the locality is missing", () => {
    expect(
      formatCircuitLocation({
        id: "monza",
        name: "Autodromo Nazionale di Monza",
        locality: null,
        country: "Italy",
      }),
    ).toBe("Italia");
  });
});

describe("formatCountry", () => {
  it("translates known country names to Italian", () => {
    expect(formatCountry("Saudi Arabia")).toBe("Arabia Saudita");
    expect(formatCountry("USA")).toBe("Stati Uniti");
    expect(formatCountry("UK")).toBe("Regno Unito");
  });

  it("keeps country names in English when requested", () => {
    expect(formatCountry("Saudi Arabia", "en")).toBe("Saudi Arabia");
  });

  it("returns unknown or empty countries unchanged or null", () => {
    expect(formatCountry("Atlantis")).toBe("Atlantis");
    expect(formatCountry("  ")).toBeNull();
    expect(formatCountry(null)).toBeNull();
  });
});

describe("formatNationality", () => {
  it("translates known nationalities to Italian", () => {
    expect(formatNationality("Dutch")).toBe("Olandese");
    expect(formatNationality("British")).toBe("Britannico");
    expect(formatNationality("Monegasque")).toBe("Monegasco");
  });

  it("keeps nationalities in English when requested", () => {
    expect(formatNationality("Dutch", "en")).toBe("Dutch");
  });

  it("returns unknown or empty nationalities unchanged or null", () => {
    expect(formatNationality("Martian")).toBe("Martian");
    expect(formatNationality("")).toBeNull();
    expect(formatNationality(undefined)).toBeNull();
  });
});

describe("formatRaceStatus", () => {
  it("translates common statuses", () => {
    expect(formatRaceStatus("Finished")).toBe("Al traguardo");
    expect(formatRaceStatus("Retired")).toBe("Ritirato");
    expect(formatRaceStatus("Gearbox")).toBe("Cambio");
  });

  it("translates lapped statuses", () => {
    expect(formatRaceStatus("Lapped")).toBe("Doppiato");
    expect(formatRaceStatus("+1 Lap")).toBe("+1 giro");
    expect(formatRaceStatus("+2 Laps")).toBe("+2 giri");
  });

  it("translates additional failure statuses", () => {
    expect(formatRaceStatus("Collision damage")).toBe("Danni da collisione");
    expect(formatRaceStatus("Oil leak")).toBe("Perdita d'olio");
    expect(formatRaceStatus("Transmission")).toBe("Trasmissione");
  });

  it("keeps unknown statuses unchanged", () => {
    expect(formatRaceStatus("Steering")).toBe("Steering");
  });

  it("translates statuses in English when requested", () => {
    expect(formatRaceStatus("Finished", "en")).toBe("Finished");
    expect(formatRaceStatus("Gearbox", "en")).toBe("Gearbox");
    expect(formatRaceStatus("+2 Laps", "en")).toBe("+2 laps");
  });
});

describe("formatPoints", () => {
  it("formats integer and decimal points", () => {
    expect(formatPoints(25)).toBe("25");
    expect(formatPoints(12.5)).toBe("12,5");
  });

  it("uses English number formatting when requested", () => {
    expect(formatPoints(12.5, "en")).toBe("12.5");
  });
});

describe("formatSessionKind", () => {
  it("translates session kinds", () => {
    expect(formatSessionKind("qualifying")).toBe("Qualifica");
    expect(formatSessionKind("qualifying", "en")).toBe("Qualifying");
  });
});

describe("formatSessionName", () => {
  it("translates practice session names", () => {
    expect(formatSessionName("First Practice")).toBe("Prime prove libere");
    expect(formatSessionName("Second Practice")).toBe("Seconde prove libere");
    expect(formatSessionName("Third Practice")).toBe("Terze prove libere");
    expect(formatSessionName("Practice 1", "en")).toBe("First practice");
  });

  it("translates qualifying and sprint session names", () => {
    expect(formatSessionName("Qualifying")).toBe("Qualifica");
    expect(formatSessionName("Sprint Shootout")).toBe("Shootout sprint");
    expect(formatSessionName("Sprint", "en")).toBe("Sprint");
  });

  it("keeps unknown session names unchanged", () => {
    expect(formatSessionName("Warm up")).toBe("Warm up");
  });
});

describe("formatDriverName", () => {
  it("joins first and last name", () => {
    expect(
      formatDriverName({
        id: "max_verstappen",
        code: "VER",
        firstName: "Max",
        lastName: "Verstappen",
      }),
    ).toBe("Max Verstappen");
  });
});
