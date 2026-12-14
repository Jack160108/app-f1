import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DriverCareerSection } from "@/components/driver-career";
import type { DriverCareer } from "@/domain";

const career: DriverCareer = {
  driver: {
    id: "kubica",
    number: 88,
    code: "KUB",
    firstName: "Robert",
    lastName: "Kubica",
    nationality: "Polish",
    dateOfBirth: "1984-12-07",
    url: null,
  },
  seasons: [
    {
      season: 2021,
      races: 2,
      wins: 0,
      podiums: 0,
      poles: 0,
      fastestLaps: 0,
    },
    {
      season: 2008,
      races: 18,
      wins: 1,
      podiums: 3,
      poles: 1,
      fastestLaps: 1,
    },
  ],
  totalRaces: 99,
  totalWins: 1,
  totalPodiums: 12,
  totalPoles: 1,
  totalFastestLaps: 1,
  totalSeasons: 7,
  firstSeason: 2006,
  lastSeason: 2021,
};

describe("DriverCareerSection", () => {
  it("renders career totals and the season-by-season table", () => {
    render(<DriverCareerSection career={career} locale="it" />);

    expect(
      screen.getByRole("heading", { name: "Statistiche di carriera" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Dal 2006 al 2021, dati Jolpica."),
    ).toBeInTheDocument();
    expect(screen.getByText("99")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();

    const table = screen.getByRole("table", {
      name: "Statistiche di carriera per stagione di Robert Kubica",
    });

    expect(
      within(table).getByRole("columnheader", { name: "Vittorie" }),
    ).toBeInTheDocument();
    const seasonLink = within(table).getByRole("link", { name: "2021" });
    expect(seasonLink).toHaveAttribute("href", "/seasons/2021/drivers/kubica");
    expect(
      within(table).getByRole("link", { name: "2008" }),
    ).toBeInTheDocument();
  });

  it("shows an empty state when there are no seasons", () => {
    render(
      <DriverCareerSection
        career={{
          ...career,
          seasons: [],
          totalRaces: 0,
          totalWins: 0,
          totalPodiums: 0,
          totalPoles: 0,
          totalFastestLaps: 0,
          totalSeasons: 0,
          firstSeason: null,
          lastSeason: null,
        }}
        locale="it"
      />,
    );

    expect(
      screen.getByText("Nessuna stagione disponibile."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
