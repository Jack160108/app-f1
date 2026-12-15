import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { RaceControlFeed } from "@/components/race-control-feed";
import type { RaceControlEntry } from "@/lib/race-control";

const entries: RaceControlEntry[] = [
  {
    id: "1",
    date: "2024-05-19T13:00:00",
    lap: 1,
    category: "Drs",
    flag: null,
    scope: null,
    driver: null,
    sector: null,
    status: "DISABLED",
    message: "DRS DISABLED",
  },
  {
    id: "2",
    date: "2024-05-19T13:10:00",
    lap: 12,
    category: "SafetyCar",
    flag: "YELLOW",
    scope: "Track",
    driver: null,
    sector: null,
    status: null,
    message: "SAFETY CAR DEPLOYED",
  },
  {
    id: "3",
    date: "2024-05-19T13:12:00",
    lap: 13,
    category: "Flag",
    flag: "RED",
    scope: "Sector",
    driver: "VER",
    sector: 2,
    status: null,
    message: "RED FLAG FOR CAR 1 (VER)",
  },
];

function renderFeed(items: ReadonlyArray<RaceControlEntry> = entries) {
  return render(<RaceControlFeed entries={items} emptyMessage="Nessun messaggio." />);
}

describe("RaceControlFeed", () => {
  it("shows every message and the result count by default", () => {
    renderFeed();

    expect(screen.getByText("3 di 3 messaggi")).toBeInTheDocument();
    expect(screen.getByText("DRS DISABLED")).toBeInTheDocument();
    expect(screen.getByText("SAFETY CAR DEPLOYED")).toBeInTheDocument();
    expect(screen.getByText("RED FLAG FOR CAR 1 (VER)")).toBeInTheDocument();
  });

  it("filters by category and flag", async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.selectOptions(screen.getByLabelText("Categoria"), "SafetyCar");
    expect(screen.getByText("1 di 3 messaggi")).toBeInTheDocument();
    expect(screen.queryByText("DRS DISABLED")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Bandiera"), "YELLOW");
    expect(screen.getByText("SAFETY CAR DEPLOYED")).toBeInTheDocument();
    expect(screen.getByText("1 di 3 messaggi")).toBeInTheDocument();
  });

  it("filters by driver", async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.selectOptions(screen.getByLabelText("Pilota"), "VER");
    expect(screen.getByText("1 di 3 messaggi")).toBeInTheDocument();
    expect(screen.getByText("RED FLAG FOR CAR 1 (VER)")).toBeInTheDocument();
  });

  it("searches messages and shows the empty state when nothing matches", async () => {
    const user = userEvent.setup();
    renderFeed();

    const search = screen.getByLabelText("Cerca");
    await user.type(search, "safety");
    expect(screen.getByText("1 di 3 messaggi")).toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "zzz");
    expect(screen.getByText("0 di 3 messaggi")).toBeInTheDocument();
    expect(
      screen.getByText("Nessun messaggio corrisponde ai filtri."),
    ).toBeInTheDocument();
  });

  it("limits the list to the last N messages", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 60 }, (_, index) => ({
      ...entries[0],
      id: `message-${index}`,
      lap: index + 1,
      message: `Message ${index + 1}`,
    }));
    renderFeed(many);

    await user.selectOptions(screen.getByLabelText("Mostra"), "50");
    expect(screen.getByText("50 di 60 messaggi")).toBeInTheDocument();
    expect(screen.queryByText("Message 10")).not.toBeInTheDocument();
    expect(screen.getByText("Message 11")).toBeInTheDocument();
    expect(screen.getByText("Message 60")).toBeInTheDocument();
  });

  it("clears every filter", async () => {
    const user = userEvent.setup();
    renderFeed();

    await user.selectOptions(screen.getByLabelText("Categoria"), "SafetyCar");
    expect(screen.getByText("1 di 3 messaggi")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Azzera filtri" }));
    expect(screen.getByText("3 di 3 messaggi")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Azzera filtri" })).not.toBeInTheDocument();
  });

  it("renders the provided empty message when there are no entries", () => {
    renderFeed([]);

    expect(screen.getByText("Nessun messaggio.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Categoria")).not.toBeInTheDocument();
  });
});
