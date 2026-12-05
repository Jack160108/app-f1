import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RaceTiming } from "@/components/race-timing";
import type { RaceResult } from "@/domain";

function result(
  id: string,
  firstName: string,
  lastName: string,
  fastestLap: RaceResult["fastestLap"],
): RaceResult {
  return {
    number: 1,
    position: 1,
    positionText: "1",
    driver: { id, firstName, lastName, code: id.slice(0, 3).toUpperCase() },
    constructor: { id: "team", name: "Team" },
    grid: 1,
    laps: 57,
    status: "Finished",
    points: 25,
    time: null,
    fastestLap,
  };
}

const results: RaceResult[] = [
  result("norris", "Lando", "Norris", {
    rank: 2,
    lap: 40,
    time: { time: "1:36.500", millis: 96_500 },
    averageSpeed: 200,
  }),
  result("verstappen", "Max", "Verstappen", {
    rank: 1,
    lap: 44,
    time: { time: "1:36.200", millis: 96_200 },
    averageSpeed: 210,
  }),
];

describe("RaceTiming", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("orders the best laps from race results and shows pit stops", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          pitStops: [
            {
              driverId: "verstappen",
              lap: 14,
              stopNumber: 1,
              time: "18:18:56",
              durationSeconds: 2.3,
            },
          ],
        }),
      })),
    );

    render(<RaceTiming season={2023} round={1} results={results} />);

    const bestLapSection = screen.getByRole("heading", {
      name: "Miglior giro",
    }).parentElement;
    expect(bestLapSection).not.toBeNull();
    if (!bestLapSection) {
      throw new Error("best lap section missing");
    }

    const rows = within(bestLapSection).getAllByRole("row");
    expect(within(rows[1]).getByText("Max Verstappen")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1:36.200")).toBeInTheDocument();
    expect(within(rows[1]).getByText("210.0 km/h")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Lando Norris")).toBeInTheDocument();

    expect(await screen.findByText("2.3 s")).toBeInTheDocument();
  });
});
