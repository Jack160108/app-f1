import { describe, expect, it } from "vitest";

import { parseRoundValue, parseSeasonValue } from "@/lib/route-params";

describe("parseSeasonValue", () => {
  it("accepts four-digit seasons from 1950 onwards", () => {
    expect(parseSeasonValue("1950")).toBe(1950);
    expect(parseSeasonValue("2026")).toBe(2026);
  });

  it("rejects invalid or too old seasons", () => {
    expect(parseSeasonValue("1949")).toBeNull();
    expect(parseSeasonValue("abc")).toBeNull();
    expect(parseSeasonValue("202")).toBeNull();
    expect(parseSeasonValue("20234")).toBeNull();
  });
});

describe("parseRoundValue", () => {
  it("accepts positive integers", () => {
    expect(parseRoundValue("1")).toBe(1);
    expect(parseRoundValue("24")).toBe(24);
  });

  it("rejects invalid rounds", () => {
    expect(parseRoundValue("0")).toBeNull();
    expect(parseRoundValue("-1")).toBeNull();
    expect(parseRoundValue("1.5")).toBeNull();
    expect(parseRoundValue("abc")).toBeNull();
  });
});
