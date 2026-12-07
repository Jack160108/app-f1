import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/components/i18n-provider";
import { SearchPalette } from "@/components/search-palette";
import type { SearchResult } from "@/lib/search";

const pushMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const driver: SearchResult = {
  type: "driver",
  id: "max_verstappen",
  label: "Max Verstappen",
  detail: "Red Bull Racing",
  href: "/seasons/2023/drivers/max_verstappen",
};

const team: SearchResult = {
  type: "constructor",
  id: "red_bull",
  label: "Red Bull Racing",
  href: "/seasons/2023/constructors/red_bull",
};

function mockSearch(results: SearchResult[]) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ query: "ver", season: 2023, results }),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPalette() {
  return render(
    <I18nProvider locale="it">
      <SearchPalette />
    </I18nProvider>,
  );
}

async function openWithShortcut(user: ReturnType<typeof userEvent.setup>) {
  await user.keyboard("{Control>}k{/Control}");
  return screen.getByRole("combobox", { name: "Ricerca globale" });
}

describe("SearchPalette", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens with Ctrl+K, searches and navigates to the active result", async () => {
    const user = userEvent.setup();
    const fetchMock = mockSearch([driver]);
    renderPalette();

    const input = await openWithShortcut(user);
    expect(input).toHaveFocus();

    await user.type(input, "ver");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/search?q=ver",
      expect.objectContaining({ signal: expect.anything() }),
    );

    await screen.findByRole("option", { name: /Max Verstappen/ });
    await user.keyboard("{Enter}");

    expect(pushMock).toHaveBeenCalledWith(
      "/seasons/2023/drivers/max_verstappen",
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("moves through results with the arrow keys", async () => {
    const user = userEvent.setup();
    mockSearch([driver, team]);
    renderPalette();

    await user.click(screen.getByRole("button", { name: /Cerca piloti/ }));
    const input = screen.getByRole("combobox", { name: "Ricerca globale" });
    await user.type(input, "re");

    await screen.findByRole("option", { name: /Max Verstappen/ });
    await user.keyboard("{ArrowDown}{Enter}");

    expect(pushMock).toHaveBeenCalledWith(
      "/seasons/2023/constructors/red_bull",
    );
  });

  it("shows the empty state when nothing matches", async () => {
    const user = userEvent.setup();
    mockSearch([]);
    renderPalette();

    const input = await openWithShortcut(user);
    await user.type(input, "williams");

    expect(await screen.findByText(/Nessun risultato/)).toBeInTheDocument();
  });

  it("shows an error when the search request fails", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 502 }),
    );
    renderPalette();

    const input = await openWithShortcut(user);
    await user.type(input, "ver");

    expect(
      await screen.findByText("Ricerca non disponibile. Riprova."),
    ).toBeInTheDocument();
  });

  it("closes with Escape and restores focus to the trigger", async () => {
    const user = userEvent.setup();
    mockSearch([]);
    renderPalette();

    const trigger = screen.getByRole("button", { name: /Cerca piloti/ });
    await user.click(trigger);
    expect(
      screen.getByRole("combobox", { name: "Ricerca globale" }),
    ).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
