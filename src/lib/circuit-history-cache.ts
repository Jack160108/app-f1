import { unstable_cache } from "next/cache";

import { getHistoricalProvider } from "@/providers";

import type { CircuitHistory } from "@/domain";

export const CIRCUIT_HISTORY_REVALIDATE_SECONDS = 10 * 60;

const getCachedCircuitHistoryEntry = unstable_cache(
  async (circuitId: string): Promise<CircuitHistory | null> =>
    getHistoricalProvider().getCircuitHistory(circuitId),
  ["circuit-history"],
  {
    revalidate: CIRCUIT_HISTORY_REVALIDATE_SECONDS,
    tags: ["circuit-history"],
  },
);

export function getCachedCircuitHistory(
  circuitId: string,
): Promise<CircuitHistory | null> {
  return getCachedCircuitHistoryEntry(circuitId);
}
