import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NextRaceCard } from "@/components/next-race-card";
import type { Race } from "@/domain";

const race: Race = {
  season: 2026,
  round: 2,
  name: "Australian Grand Prix",
  circuit: {
    id: "melbourne",
    name: "Albert Park Circuit",
    locality: "Melbourne",
    country: "Australia",
  },
  date: "2026-03-08",
  time: "15:00:00Z",
};

const now = new Date("2026-03-08T14:59:50Z");
const startsAt = new Date("2026-03-08T15:00:00Z");

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("NextRaceCard", () => {
  it("renders the upcoming race with a countdown and a link", () => {
    render(
      <NextRaceCard
        season={2026}
        race={race}
        state="upcoming"
        startsAt={startsAt}
        now={now}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Australian Grand Prix" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Round 2/)).toBeInTheDocument();
    expect(screen.getByText(/Albert Park Circuit/)).toBeInTheDocument();
    expect(screen.getByText(/8 mar 2026/)).toBeInTheDocument();
    expect(screen.getByText("Inizia tra")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:10");

    const link = screen.getByRole("link", { name: "Dettagli gara" });
    expect(link).toHaveAttribute("href", "/seasons/2026/races/2");
  });

  it("shows a sprint badge when the race has a sprint session", () => {
    render(
      <NextRaceCard
        season={2026}
        race={{
          ...race,
          sessions: [
            {
              kind: "sprint",
              name: "Sprint",
              date: "2026-03-07",
              time: "15:00:00Z",
            },
          ],
        }}
        state="upcoming"
        startsAt={startsAt}
        now={now}
      />,
    );

    const section = screen.getByRole("region", {
      name: "Australian Grand Prix",
    });
    expect(within(section).getByText("Sprint")).toBeInTheDocument();
  });

  it("hides the countdown for a completed race", () => {
    render(
      <NextRaceCard
        season={2026}
        race={race}
        state="completed"
        startsAt={startsAt}
        now={new Date("2026-04-01T00:00:00Z")}
      />,
    );

    expect(screen.getByText("Ultima gara")).toBeInTheDocument();
    expect(screen.queryByText("Inizia tra")).not.toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  it("translates the card in English", () => {
    render(
      <NextRaceCard
        season={2026}
        race={race}
        state="upcoming"
        startsAt={startsAt}
        now={now}
        locale="en"
      />,
    );

    expect(screen.getByText("Next race")).toBeInTheDocument();
    expect(screen.getByText(/8 Mar 2026/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Race details" }),
    ).toBeInTheDocument();
  });
});
