import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RaceResultsTable } from "@/components/race-results-table";
import type { RaceResult } from "@/domain";

const results: RaceResult[] = [
  {
    position: 1,
    positionText: "1",
    driver: {
      id: "max_verstappen",
      code: "VER",
      firstName: "Max",
      lastName: "Verstappen",
    },
    constructor: { id: "red_bull", name: "Red Bull" },
    grid: 1,
    laps: 57,
    status: "Finished",
    points: 25,
    time: { time: "1:33:56.736" },
    fastestLap: { rank: 1, lap: 44, time: { time: "1:36.123" } },
  },
  {
    position: 19,
    positionText: "R",
    driver: {
      id: "hulkenberg",
      code: "HUL",
      firstName: "Nico",
      lastName: "Hulkenberg",
    },
    constructor: { id: "haas", name: "Haas" },
    grid: 12,
    laps: 39,
    status: "Retired",
    points: 0,
    time: null,
    fastestLap: null,
  },
];

describe("RaceResultsTable", () => {
  it("renders race results with times, teams, points and status", () => {
    render(
      <RaceResultsTable
        results={results}
        caption="Risultati della gara"
        emptyMessage="Nessun risultato"
      />,
    );

    const table = screen.getByRole("table", {
      name: "Risultati della gara",
    });
    const rows = within(table).getAllByRole("row");

    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText("Max Verstappen")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Red Bull")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1:33:56.736")).toBeInTheDocument();
    expect(within(rows[1]).getByText("25")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Al traguardo")).toBeInTheDocument();
  });

  it("highlights the driver with the fastest lap", () => {
    render(
      <RaceResultsTable
        results={results}
        caption="Risultati della gara"
        emptyMessage="Nessun risultato"
      />,
    );

    const rows = screen.getAllByRole("row");

    expect(within(rows[1]).getByTitle("Giro più veloce")).toBeInTheDocument();
    expect(rows[1]).toHaveClass("bg-purple-50/80");
    expect(within(rows[2]).queryByTitle("Giro più veloce")).toBeNull();
  });

  it("shows a dash for missing times and translates retirement status", () => {
    render(
      <RaceResultsTable
        results={results}
        caption="Risultati della gara"
        emptyMessage="Nessun risultato"
      />,
    );

    const rows = screen.getAllByRole("row");

    expect(within(rows[2]).getByText("Ritirato")).toBeInTheDocument();
    expect(within(rows[2]).getByText("—")).toBeInTheDocument();
  });

  it("shows an empty state when there are no results", () => {
    render(
      <RaceResultsTable
        results={[]}
        caption="Risultati della gara"
        emptyMessage="Nessun risultato disponibile."
      />,
    );

    expect(
      screen.getByText("Nessun risultato disponibile."),
    ).toBeInTheDocument();
  });
});
