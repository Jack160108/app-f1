import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DriverStandingsTable } from "@/components/driver-standings-table";
import type { DriverStanding } from "@/domain";

const standing: DriverStanding = {
  position: 1,
  points: 575,
  wins: 19,
  driver: {
    id: "max_verstappen",
    code: "VER",
    firstName: "Max",
    lastName: "Verstappen",
    nationality: "Dutch",
  },
  constructors: [{ id: "red_bull", name: "Red Bull", nationality: "Austrian" }],
};

describe("DriverStandingsTable", () => {
  it("renders the constructors instead of the object constructor name", () => {
    render(<DriverStandingsTable drivers={[standing]} season={2023} />);

    expect(screen.getByText("Red Bull")).toBeInTheDocument();
    expect(screen.queryByText("Object")).toBeNull();
    expect(screen.getByText("Olandese")).toBeInTheDocument();
  });

  it("joins multiple constructors", () => {
    render(
      <DriverStandingsTable
        drivers={[
          {
            ...standing,
            constructors: [
              { id: "ferrari", name: "Ferrari" },
              { id: "mclaren", name: "McLaren" },
            ],
          },
        ]}
        season={2023}
      />,
    );

    expect(screen.getByText("Ferrari, McLaren")).toBeInTheDocument();
  });

  it("shows an empty state when there are no drivers", () => {
    render(<DriverStandingsTable drivers={[]} season={2023} />);

    expect(
      screen.getByText("Nessun dato disponibile per questa stagione."),
    ).toBeInTheDocument();
  });
});
