import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { setLocaleAction } = vi.hoisted(() => ({
  setLocaleAction: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/locale-actions", () => ({ setLocaleAction }));

import { I18nProvider, useI18n } from "@/components/i18n-provider";
import { LanguageSwitcher } from "@/components/language-switcher";

function Probe() {
  const { locale, t } = useI18n();
  return (
    <p data-testid="probe">
      {locale}:{t("nav.calendar")}
    </p>
  );
}

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    setLocaleAction.mockClear();
  });

  it("renders the active locale and submits the requested one", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="it">
        <LanguageSwitcher />
        <Probe />
      </I18nProvider>,
    );

    expect(screen.getByTestId("probe")).toHaveTextContent("it:Calendario");
    expect(
      screen.getByRole("button", { name: "IT — Italiano" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "EN — English" }),
    ).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: "EN — English" }));

    await waitFor(() => {
      expect(setLocaleAction).toHaveBeenCalledTimes(1);
    });
    expect(setLocaleAction.mock.calls[0]?.[0]).toBe("en");
  });

  it("disables the active language", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="it">
        <LanguageSwitcher />
      </I18nProvider>,
    );

    const active = screen.getByRole("button", { name: "IT — Italiano" });
    expect(active).toBeDisabled();

    await user.click(active);
    expect(setLocaleAction).not.toHaveBeenCalled();
  });
});
