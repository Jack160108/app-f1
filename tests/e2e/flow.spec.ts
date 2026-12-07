import { expect, test } from "@playwright/test";

test("naviga stagione, gara, classifiche e dettaglio pilota", async ({
  page,
}) => {
  await page.goto("/seasons/2023");

  await expect(
    page.getByRole("heading", { name: "Stagione 2023" }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Bahrain Grand Prix/ }).click();
  await expect(
    page.getByRole("heading", { name: "Bahrain Grand Prix" }),
  ).toBeVisible();

  await page.goto("/seasons/2023/standings");
  await expect(
    page.getByRole("heading", { name: "Classifica piloti e costruttori" }),
  ).toBeVisible();
  await expect(page.getByText("Max Verstappen")).toBeVisible();

  await page.getByRole("link", { name: "Max Verstappen" }).click();
  await expect(
    page.getByRole("heading", { name: "Max Verstappen" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Risultati della stagione" }),
  ).toBeVisible();
});

test("cerca un pilota dalla palette e apre la scheda", async ({ page }) => {
  await page.goto("/seasons/2023");

  await page.getByRole("button", { name: /Cerca piloti/ }).click();
  const input = page.getByRole("combobox", { name: "Ricerca globale" });
  await expect(input).toBeVisible();

  await input.fill("Verstappen");
  await expect(
    page.getByRole("option", { name: /Max Verstappen/ }),
  ).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Max Verstappen" }),
  ).toBeVisible();
});

test("cambia lingua in inglese e la mantiene dopo il reload", async ({
  page,
}) => {
  await page.goto("/seasons/2023");
  await expect(
    page.getByRole("heading", { name: "Stagione 2023" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "English" }).click();
  await expect(
    page.getByRole("heading", { name: "Season 2023" }),
  ).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Season 2023" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Calendar" }).first(),
  ).toBeVisible();
});
