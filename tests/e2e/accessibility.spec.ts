import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const pages = [
  {
    name: "home",
    path: "/",
    heading: "Stagione 2023",
  },
  {
    name: "gara",
    path: "/seasons/2023/races/1",
    heading: "Bahrain Grand Prix",
  },
  {
    name: "classifiche",
    path: "/seasons/2023/standings",
    heading: "Classifica piloti e costruttori",
  },
  {
    name: "pilota",
    path: "/seasons/2023/drivers/max_verstappen",
    heading: "Max Verstappen",
  },
  {
    name: "confronto",
    path: "/seasons/2023/compare?drivers=max_verstappen,perez",
    heading: "Confronto piloti",
  },
  {
    name: "circuito",
    path: "/circuits/bahrain",
    heading: "Bahrain International Circuit",
  },
];

async function waitForPage(page: Page, heading: string): Promise<void> {
  await expect(
    page.getByRole("heading", { name: heading }).first(),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
}

for (const { name, path, heading } of pages) {
  test(`accessibilità: ${name}`, async ({ page }) => {
    await page.goto(path);
    await waitForPage(page, heading);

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
}
