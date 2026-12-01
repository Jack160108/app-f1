import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { RaceTabs } from "@/components/race-tabs";
import type { QualifyingResult, RaceResult } from "@/domain";

function createRaceResult(driverId: string, points: number): RaceResult {
  return {
    position: 1,
    positionText: "1",
    driver: {
      id: driverId,
      code: null,
      firstName: "Test",
      lastName: driverId,
    },
    constructor: { id: "team", name: "Team" },
    grid: 1,
    laps: 57,
    status: "Finished",
    points,
    time: { time: "1:30:00.000" },
    fastestLap: null,
  };
}

const results = [createRaceResult("winner", 25)];

const qualifying: QualifyingResult[] = [
  {
    position: 1,
    driver: {
      id: "winner",
      code: null,
      firstName: "Test",
      lastName: "winner",
    },
    constructor: { id: "team", name: "Team" },
    q1: "1:30.000",
    q2: "1:29.500",
    q3: "1:29.000",
  },
];

const sprint = [createRaceResult("sprint_winner", 8)];

describe("RaceTabs", () => {
  it("shows the race tab by default and hides the sprint tab without data", () => {
    render(<RaceTabs results={results} qualifying={qualifying} sprint={[]} />);

    expect(screen.getByRole("tab", { name: "Gara" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Qualifica" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.queryByRole("tab", { name: "Sprint" })).toBeNull();
    expect(
      screen.getByRole("table", { name: "Risultati della gara" }),
    ).toBeInTheDocument();
  });

  it("switches to the qualifying tab", async () => {
    const user = userEvent.setup();
    render(<RaceTabs results={results} qualifying={qualifying} sprint={[]} />);

    await user.click(screen.getByRole("tab", { name: "Qualifica" }));

    const panel = screen.getByRole("tabpanel");
    expect(
      within(panel).getByRole("table", { name: "Risultati delle qualifiche" }),
    ).toBeInTheDocument();
  });

  it("shows the sprint tab only when sprint results exist", async () => {
    const user = userEvent.setup();
    render(
      <RaceTabs results={results} qualifying={qualifying} sprint={sprint} />,
    );

    const sprintTab = screen.getByRole("tab", { name: "Sprint" });
    await user.click(sprintTab);

    expect(sprintTab).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(
      within(panel).getByRole("table", { name: "Risultati dello sprint" }),
    ).toBeInTheDocument();
  });

  it("supports arrow key navigation between tabs", async () => {
    const user = userEvent.setup();
    render(<RaceTabs results={results} qualifying={qualifying} sprint={[]} />);

    screen.getByRole("tab", { name: "Gara" }).focus();
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("tab", { name: "Qualifica" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
