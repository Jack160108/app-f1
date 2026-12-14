import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RaceCalendar } from "@/components/race-calendar";
import type { Race } from "@/domain";

const races: Race[] = [
  {
    season: 2023,
    round: 2,
    name: "Saudi Arabian Grand Prix",
    circuit: {
      id: "jeddah",
      name: "Jeddah Corniche Circuit",
      locality: "Jeddah",
      country: "Saudi Arabia",
    },
    date: "2023-03-19",
    time: "17:00:00Z",
  },
  {
    season: 2023,
    round: 1,
    name: "Bahrain Grand Prix",
    circuit: {
      id: "bahrain",
      name: "Bahrain International Circuit",
      locality: "Sakhir",
      country: "Bahrain",
    },
    date: "2023-03-05",
    time: null,
  },
];

describe("RaceCalendar", () => {
  it("renders races ordered by round with dates, circuits and links", () => {
    render(<RaceCalendar season={2023} races={races} />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(6);
    expect(links[0]).toHaveAttribute("href", "/seasons/2023/races/1");
    expect(links[1]).toHaveAttribute("href", "/circuits/bahrain");
    expect(links[2]).toHaveAttribute("href", "/seasons/2023/races/1");
    expect(links[3]).toHaveAttribute("href", "/seasons/2023/races/2");
    expect(links[4]).toHaveAttribute("href", "/circuits/jeddah");
    expect(links[5]).toHaveAttribute("href", "/seasons/2023/races/2");

    expect(
      within(links[0]).getByText("Bahrain Grand Prix"),
    ).toBeInTheDocument();
    expect(
      within(links[1]).getByText("Bahrain International Circuit"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/5 mar 2023/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/19 mar 2023/).length).toBeGreaterThan(0);
  });

  it("shows an empty state when there are no races", () => {
    render(<RaceCalendar season={2023} races={[]} />);

    expect(screen.getByText(/Nessuna gara/)).toBeInTheDocument();
  });
});
