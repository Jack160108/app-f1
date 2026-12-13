import { expect, test, type Page } from "@playwright/test";

test.skip(
  !process.env.CI || process.platform !== "linux",
  "Le baseline visive sono generate su Linux in CI",
);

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
];

async function waitForPage(page: Page, heading: string): Promise<void> {
  await expect(
    page.getByRole("heading", { name: heading }).first(),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

for (const { name, path, heading } of pages) {
  test(`regressione visiva: ${name}`, async ({ page }) => {
    await page.goto(path);
    await waitForPage(page, heading);

    if (name === "classifiche") {
      await expect(
        page.getByRole("img", {
          name: /evoluzione dei punti dei piloti nella stagione/i,
        }),
      ).toBeVisible();
    }

    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  });
}
