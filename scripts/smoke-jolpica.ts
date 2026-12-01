import { createHttpClient } from "../src/lib/http";
import { TokenBucketRateLimiter } from "../src/lib/rate-limiter";
import {
  JOLPICA_RATE_LIMIT,
  createJolpicaClient,
} from "../src/providers/jolpica/client";

async function main(): Promise<void> {
  const http = createHttpClient();
  const rateLimiter = new TokenBucketRateLimiter(JOLPICA_RATE_LIMIT);
  const client = createJolpicaClient({ http, rateLimiter });

  const races = await client.getSchedule(2023);
  console.log(`2023 Formula 1 calendar (${races.length} races)`);

  for (const race of races) {
    const location = race.Circuit.Location;
    console.log(
      `${race.round.padStart(2, "0")} | ${race.date} | ${race.raceName} | ${location.locality}, ${location.country}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
