import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SeasonSelector } from "@/components/season-selector";

const pushMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const seasons = [{ year: 2023 }, { year: 2022 }, { year: 2024 }];

describe("SeasonSelector", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("lists seasons from newest to oldest", () => {
    render(<SeasonSelector seasons={seasons} currentSeason={2023} />);

    expect(
      screen.getAllByRole("option").map((option) => option.textContent),
    ).toEqual(["2024", "2023", "2022"]);
  });

  it("selects the current season", () => {
    render(<SeasonSelector seasons={seasons} currentSeason={2023} />);

    expect(screen.getByLabelText("Stagione")).toHaveValue("2023");
  });

  it("navigates to the selected season", async () => {
    const user = userEvent.setup();
    render(<SeasonSelector seasons={seasons} currentSeason={2023} />);

    await user.selectOptions(screen.getByLabelText("Stagione"), "2022");

    expect(pushMock).toHaveBeenCalledWith("/seasons/2022");
  });

  it("preserves the standings page when changing season", async () => {
    const user = userEvent.setup();
    render(
      <SeasonSelector
        seasons={seasons}
        currentSeason={2023}
        target="standings"
      />,
    );

    await user.selectOptions(screen.getByLabelText("Stagione"), "2022");

    expect(pushMock).toHaveBeenCalledWith("/seasons/2022/standings");
  });

  it("keeps the driver detail page when changing season", async () => {
    const user = userEvent.setup();
    render(
      <SeasonSelector
        seasons={seasons}
        currentSeason={2023}
        target="driver"
        entityId="max_verstappen"
      />,
    );

    await user.selectOptions(screen.getByLabelText("Stagione"), "2022");

    expect(pushMock).toHaveBeenCalledWith(
      "/seasons/2022/drivers/max_verstappen",
    );
  });

  it("keeps the constructor detail page when changing season", async () => {
    const user = userEvent.setup();
    render(
      <SeasonSelector
        seasons={seasons}
        currentSeason={2023}
        target="constructor"
        entityId="red_bull"
      />,
    );

    await user.selectOptions(screen.getByLabelText("Stagione"), "2022");

    expect(pushMock).toHaveBeenCalledWith(
      "/seasons/2022/constructors/red_bull",
    );
  });
});
