import { unstable_cache } from "next/cache";

import { getHistoricalProvider } from "@/providers";

import type { DriverCareer } from "@/domain";

export const DRIVER_CAREER_REVALIDATE_SECONDS = 6 * 60 * 60;

const getCachedDriverCareerEntry = unstable_cache(
  async (driverId: string): Promise<DriverCareer | null> =>
    getHistoricalProvider().getDriverCareer(driverId),
  ["driver-career"],
  {
    revalidate: DRIVER_CAREER_REVALIDATE_SECONDS,
    tags: ["driver-career"],
  },
);

export function getCachedDriverCareer(
  driverId: string,
): Promise<DriverCareer | null> {
  return getCachedDriverCareerEntry(driverId);
}
