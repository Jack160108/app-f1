import { describe, expect, it } from "vitest";

import { formatCircuitLocation, formatRaceDate } from "@/lib/format";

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
