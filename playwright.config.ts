import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  snapshotPathTemplate: "{testDir}/{testFilePath}-snapshots/{arg}{ext}",
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      maxDiffPixelRatio: 0.01,
      scale: "css",
    },
  },
  use: {
    baseURL,
    trace: "on-first-retry",
    colorScheme: "light",
    locale: "it-IT",
    reducedMotion: "reduce",
    timezoneId: "Europe/Rome",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 900 },
      },
    },
  ],
  webServer: {
    command: process.env.CI
      ? `pnpm build && pnpm exec next start --port ${PORT}`
      : `pnpm exec next dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      PITWALL_E2E_FIXTURES: "1",
      PITWALL_E2E_DIST: ".next-e2e",
      F1_LIVE_REPLAY_FILE: "tests/fixtures/f1-live/imola-2024-live.jsonl",
      F1_LIVE_REPLAY_SESSION_FILE:
        "tests/fixtures/f1-live/imola-2024-subscribe.json",
      F1_LIVE_REPLAY_INTERVAL_MS: "60000",
    },
  },
});
