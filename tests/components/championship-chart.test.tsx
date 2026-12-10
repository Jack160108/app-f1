import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChampionshipChart } from "@/components/championship-chart";
import type { ChampionshipProgression } from "@/domain";

const driverA = {
  id: "driver_a",
  code: "DRA",
  firstName: "Alpha",
  lastName: "Driver",
};
const driverB = {
  id: "driver_b",
  code: "DRB",
  firstName: "Beta",
  lastName: "Driver",
};
const teamX = { id: "team_x", name: "Team X" };
const teamY = { id: "team_y", name: "Team Y" };

const progression: ChampionshipProgression = {
  season: 2023,
  totalRounds: 2,
  drivers: [
    {
      driver: driverA,
      constructor: teamX,
      progression: [
        { round: 1, position: 1, totalPoints: 25 },
        { round: 2, position: 1, totalPoints: 50 },
      ],
    },
    {
      driver: driverB,
      constructor: teamY,
      progression: [
        { round: 1, position: 2, totalPoints: 18 },
        { round: 2, position: 2, totalPoints: 36 },
      ],
    },
  ],
  constructors: [
    {
      constructor: teamX,
      progression: [
        { round: 1, position: 1, totalPoints: 43 },
        { round: 2, position: 1, totalPoints: 86 },
      ],
    },
    {
      constructor: teamY,
      progression: [
        { round: 1, position: 2, totalPoints: 30 },
        { round: 2, position: 2, totalPoints: 60 },
      ],
    },
  ],
};

describe("ChampionshipChart", () => {
  it("renders an accessible image and the drivers tab by default", () => {
    render(<ChampionshipChart progression={progression} />);

    expect(
      screen.getByRole("img", {
        name: /evoluzione dei punti dei piloti nella stagione 2023/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Alpha Driver").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Beta Driver").length).toBeGreaterThan(0);
  });

  it("switches to constructors when the tab is pressed", () => {
    render(<ChampionshipChart progression={progression} />);

    fireEvent.click(screen.getByRole("button", { name: "Costruttori" }));

    expect(screen.getAllByText("Team X").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Team Y").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", {
        name: /evoluzione dei punti dei costruttori nella stagione 2023/i,
      }),
    ).toBeInTheDocument();
  });

  it("shows the equivalent data table", () => {
    render(<ChampionshipChart progression={progression} />);

    expect(screen.getByText(/mostra la tabella dei dati/i)).toBeInTheDocument();
    expect(
      screen.getByRole("table", {
        name: /punti accumulati dai piloti round per round/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders nothing when there is no progression data", () => {
    const { container } = render(
      <ChampionshipChart
        progression={{
          season: 2023,
          totalRounds: 0,
          drivers: [],
          constructors: [],
        }}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
