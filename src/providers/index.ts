import { join } from "node:path";

import { createFileCache, type Cache } from "@/lib/cache";
import { createHttpClient, type HttpClient } from "@/lib/http";

import { createJolpicaClient } from "./jolpica/client";
import { createJolpicaProvider } from "./jolpica/provider";
import { createOpenF1Provider as createOpenF1HistoricalProvider } from "./openf1/provider";
import type { HistoricalProvider, LiveProvider } from "./types";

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
  defaultProvider ??= createHistoricalProvider();
  return defaultProvider;
}

export function getOpenF1Provider(): HistoricalProvider & LiveProvider {
  return createOpenF1HistoricalProvider() as unknown as HistoricalProvider & LiveProvider;
}