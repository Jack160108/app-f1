import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConstructorStandingsTable } from "@/components/constructor-standings-table";

describe("ConstructorStandingsTable", () => {
  it("shows an empty state when there are no constructors", () => {
    render(<ConstructorStandingsTable constructors={[]} season={2023} />);

    expect(
      screen.getByText("Nessuna classifica costruttori per questa stagione."),
    ).toBeInTheDocument();
  });
});
