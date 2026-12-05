import { join } from "node:path";

import { createFileCache, type Cache } from "@/lib/cache";
import { createHttpClient, type HttpClient } from "@/lib/http";

import { createE2EFixtureProvider } from "./e2e-fixture";
import { getF1LiveProvider } from "./f1live/provider";
import { createJolpicaClient } from "./jolpica/client";
import { createJolpicaProvider } from "./jolpica/provider";
import { getOpenF1ExtrasProvider } from "./openf1/provider";
import type { HistoricalProvider, LiveProvider } from "./types";

export { getOpenF1ExtrasProvider };

export * from "./types";

export interface HistoricalProviderOptions {
  http?: HttpClient;
  cache?: Cache | null;
  baseUrl?: string;
}

export function createHistoricalProvider(
  options: HistoricalProviderOptions = {},
): HistoricalProvider {
  const http = options.http ?? createHttpClient();
  const cache =
    options.cache === undefined
      ? createFileCache({ directory: join(process.cwd(), ".cache", "jolpica") })
      : options.cache;
  const client = createJolpicaClient({ http, cache, baseUrl: options.baseUrl });
  return createJolpicaProvider(client);
}

let defaultProvider: HistoricalProvider | null = null;

export function getHistoricalProvider(): HistoricalProvider {
  if (process.env.PITWALL_E2E_FIXTURES === "1") {
    defaultProvider ??= createE2EFixtureProvider();
  } else {
    defaultProvider ??= createHistoricalProvider();
  }
  return defaultProvider;
}

export function getLiveProvider(): LiveProvider {
  return getF1LiveProvider();
}
