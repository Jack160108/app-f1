import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SeasonNav } from "@/components/season-nav";

const pathnameMock = vi.hoisted(() => ({ current: "/seasons/2023" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock.current,
}));

describe("SeasonNav", () => {
  beforeEach(() => {
    pathnameMock.current = "/seasons/2023";
  });

  it("links calendar and standings for the current season", () => {
    render(<SeasonNav season={2023} />);

    expect(screen.getByRole("link", { name: "Calendario" })).toHaveAttribute(
      "href",
      "/seasons/2023",
    );
    expect(screen.getByRole("link", { name: "Classifiche" })).toHaveAttribute(
      "href",
      "/seasons/2023/standings",
    );
  });

  it("marks the calendar as current on the season page", () => {
    render(<SeasonNav season={2023} />);

    expect(screen.getByRole("link", { name: "Calendario" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Classifiche" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("marks standings as current on the standings page", () => {
    pathnameMock.current = "/seasons/2023/standings";
    render(<SeasonNav season={2023} />);

    expect(screen.getByRole("link", { name: "Classifiche" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Calendario" }),
    ).not.toHaveAttribute("aria-current");
  });
});
