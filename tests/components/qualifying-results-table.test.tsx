import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QualifyingResultsTable } from "@/components/qualifying-results-table";
import type { QualifyingResult } from "@/domain";

const results: QualifyingResult[] = [
  {
    position: 2,
    driver: {
      id: "perez",
      code: "PER",
      firstName: "Sergio",
      lastName: "Pérez",
    },
    constructor: { id: "red_bull", name: "Red Bull" },
    q1: "1:31.479",
    q2: null,
    q3: null,
  },
  {
    position: 1,
    driver: {
      id: "max_verstappen",
      code: "VER",
      firstName: "Max",
      lastName: "Verstappen",
    },
    constructor: { id: "red_bull", name: "Red Bull" },
    q1: "1:31.295",
    q2: "1:30.503",
    q3: "1:29.708",
  },
];

describe("QualifyingResultsTable", () => {
  it("renders qualifying results ordered by position", () => {
    render(<QualifyingResultsTable results={results} />);

    const table = screen.getByRole("table", {
      name: "Risultati delle qualifiche",
    });
    const rows = within(table).getAllByRole("row");

    expect(rows).toHaveLength(3);
    expect(within(rows[1]).getByText("Max Verstappen")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1:29.708")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Sergio Pérez")).toBeInTheDocument();
  });

  it("shows a dash for missing qualifying phases", () => {
    render(<QualifyingResultsTable results={results} />);

    const rows = screen.getAllByRole("row");

    expect(within(rows[2]).getAllByText("—")).toHaveLength(2);
  });

  it("shows an empty state when qualifying data is unavailable", () => {
    render(<QualifyingResultsTable results={[]} />);

    expect(
      screen.getByText("Qualifica non disponibile per questa gara."),
    ).toBeInTheDocument();
  });
});
