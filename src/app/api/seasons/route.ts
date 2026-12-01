import { createSeasonsRoute } from "@/app/api/_lib/routes";
import { getHistoricalProvider } from "@/providers";

export const GET = createSeasonsRoute(getHistoricalProvider);
