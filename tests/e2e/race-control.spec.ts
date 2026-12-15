import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("filtra i messaggi della direzione gara nel live replay", async ({
  page,
}) => {
  await page.goto("/live");

  await expect(
    page.getByRole("heading", { name: "Emilia Romagna Grand Prix" }),
  ).toBeVisible();

  const feed = page.getByRole("region", { name: "Messaggi direzione gara" });
  await expect(feed.getByText("PIT EXIT CLOSED")).toBeVisible();
  await expect(page.getByText("9 di 9 messaggi")).toBeVisible();

  await page.getByLabel("Categoria").selectOption("Flag");
  await expect(feed.getByText("GREEN LIGHT - PIT EXIT OPEN")).toBeVisible();
  await expect(feed.getByText("PIT EXIT CLOSED")).toBeHidden();
  await expect(page.getByText("7 di 9 messaggi")).toBeVisible();

  await page.getByLabel("Bandiera").selectOption("DOUBLE YELLOW");
  await expect(
    feed.getByText("DOUBLE YELLOW IN TRACK SECTOR 14"),
  ).toBeVisible();
  await expect(page.getByText("1 di 9 messaggi")).toBeVisible();

  await page.getByRole("button", { name: "Azzera filtri" }).click();
  await page.getByRole("searchbox", { name: "Cerca" }).fill("rain");
  await expect(
    feed.getByText("RISK OF RAIN FOR F1 RACE IS 10%"),
  ).toBeVisible();
  await expect(feed.getByText("PIT EXIT CLOSED")).toBeHidden();

  await page.getByRole("searchbox", { name: "Cerca" }).fill("zzz");
  await expect(
    feed.getByText("Nessun messaggio corrisponde ai filtri."),
  ).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(
    blocking.map(
      (violation) =>
        `${violation.id}: ${violation.help} (${violation.nodes.length} nodi)`,
    ),
  ).toEqual([]);
});
