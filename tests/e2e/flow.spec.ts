import { expect, test } from "@playwright/test";

test("naviga stagione, gara, classifiche e dettaglio pilota", async ({
  page,
}) => {
  await page.goto("/seasons/2023");

  await expect(
    page.getByRole("heading", { name: "Stagione 2023" }),
  ).toBeVisible();

  await page
    .getByRole("link", { name: "Bahrain Grand Prix", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Bahrain Grand Prix" }),
  ).toBeVisible();

  await page.goto("/seasons/2023/standings");
  await expect(
    page.getByRole("heading", { name: "Classifica piloti e costruttori" }),
  ).toBeVisible();
  const driversPanel = page.getByRole("tabpanel", { name: "Piloti" });
  const verstappen = driversPanel
    .getByRole("link", { name: "Max Verstappen" })
    .first();
  await expect(verstappen).toBeVisible();

  await verstappen.click();
  await expect(
    page.getByRole("heading", { name: "Max Verstappen" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Risultati della stagione" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Statistiche di carriera" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", {
      name: "Statistiche di carriera per stagione di Max Verstappen",
    }),
  ).toBeVisible();
});

test("confronta due piloti dal profilo pilota", async ({ page }) => {
  await page.goto("/seasons/2023/drivers/max_verstappen");
  await page.getByRole("link", { name: "Confronta" }).first().click();

  await expect(
    page.getByRole("heading", { name: "Confronto piloti" }),
  ).toBeVisible();
  await page.getByLabel("Secondo pilota").selectOption("perez");
  await page.getByRole("button", { name: "Confronta" }).click();

  await expect(page.getByRole("heading", { name: "Riepilogo" })).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Testa a testa" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Round per round" }),
  ).toBeVisible();
});

test("gestisce una query di confronto non valida", async ({ page }) => {
  await page.goto(
    "/seasons/2023/compare?drivers=max_verstappen,max_verstappen",
  );

  await expect(
    page.getByRole("heading", { name: "Confronto piloti" }),
  ).toBeVisible();
  await expect(
    page.locator("#main-content").getByText(/Scegli due piloti diversi/),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Testa a testa" }),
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

test("mostra l'evoluzione del campionato nella pagina classifiche", async ({
  page,
}) => {
  await page.goto("/seasons/2023/standings");

  await expect(
    page.getByRole("heading", { name: "Evoluzione del campionato" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", {
      name: /evoluzione dei punti dei piloti nella stagione/i,
    }),
  ).toBeVisible();

  const group = page.getByRole("group", {
    name: "Scegli tra piloti e costruttori",
  });
  await group.getByRole("button", { name: "Costruttori" }).click();
  await expect(
    page.getByRole("img", {
      name: /evoluzione dei punti dei costruttori nella stagione/i,
    }),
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

test("apre la scheda circuito dal calendario", async ({ page }) => {
  await page.goto("/seasons/2023");

  await page
    .getByRole("link", { name: "Bahrain International Circuit" })
    .click();

  await expect(
    page.getByRole("heading", { name: "Bahrain International Circuit" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Albo del circuito" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Ultime edizioni" }),
  ).toBeVisible();
});

test("apre la scheda circuito dalla pagina gara", async ({ page }) => {
  await page.goto("/seasons/2023/races/1");

  await page.getByRole("link", { name: "Scheda circuito" }).click();

  await expect(
    page.getByRole("heading", { name: "Bahrain International Circuit" }),
  ).toBeVisible();
});

test("gestisce un circuito inesistente con la pagina non trovata", async ({
  page,
}) => {
  const response = await page.goto("/circuits/circuito-inesistente");

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "Pagina non trovata" }),
  ).toBeVisible();
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});
