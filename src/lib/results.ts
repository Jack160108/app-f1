import type { RaceResult, SprintResult } from "@/domain";

type Result = RaceResult | SprintResult;

export function parseLapTimeToMillis(value: string): number | null {
  const match = /^(\d+):(\d{2})\.(\d{1,3})$/.exec(value.trim());
  if (match === null) {
    return null;
  }

  const [, minutes, seconds, fraction] = match;
  return (
    Number(minutes) * 60_000 +
    Number(seconds) * 1_000 +
    Number(fraction.padEnd(3, "0"))
  );
}

export function findFastestLapDriverId(
  results: readonly Result[],
): string | null {
  const ranked = results.find((result) => result.fastestLap?.rank === 1);
  if (ranked !== undefined) {
    return ranked.driver.id;
  }

  let fastest: { driverId: string; millis: number } | null = null;
  for (const result of results) {
    const time = result.fastestLap?.time;
    if (time === null || time === undefined) {
      continue;
    }

    const millis =
      typeof time.millis === "number"
        ? time.millis
        : parseLapTimeToMillis(time.time);
    if (millis === null) {
      continue;
    }

    if (fastest === null || millis < fastest.millis) {
      fastest = { driverId: result.driver.id, millis };
    }
  }

  return fastest?.driverId ?? null;
}
