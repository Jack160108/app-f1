import { describe, expect, it } from "vitest";

import {
  formatCircuitLocation,
  formatDriverName,
  formatPoints,
  formatRaceDate,
  formatRaceStatus,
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
});

describe("formatCircuitLocation", () => {
  it("joins locality and country", () => {
    expect(
      formatCircuitLocation({
        id: "bahrain",
        name: "Bahrain International Circuit",
        locality: "Sakhir",
        country: "Bahrain",
      }),
    ).toBe("Sakhir, Bahrain");
  });

  it("falls back to the country when the locality is missing", () => {
    expect(
      formatCircuitLocation({
        id: "monza",
        name: "Autodromo Nazionale di Monza",
        locality: null,
        country: "Italy",
      }),
    ).toBe("Italy");
  });
});

describe("formatRaceStatus", () => {
  it("translates common statuses", () => {
    expect(formatRaceStatus("Finished")).toBe("Al traguardo");
    expect(formatRaceStatus("Retired")).toBe("Ritirato");
    expect(formatRaceStatus("Gearbox")).toBe("Cambio");
  });

  it("translates lapped statuses", () => {
    expect(formatRaceStatus("+1 Lap")).toBe("+1 giro");
    expect(formatRaceStatus("+2 Laps")).toBe("+2 giri");
  });

  it("keeps unknown statuses unchanged", () => {
    expect(formatRaceStatus("Steering")).toBe("Steering");
  });
});

describe("formatPoints", () => {
  it("formats integer and decimal points", () => {
    expect(formatPoints(25)).toBe("25");
    expect(formatPoints(12.5)).toBe("12,5");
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
