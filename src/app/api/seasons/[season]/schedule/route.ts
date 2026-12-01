import { createScheduleRoute } from "@/app/api/_lib/routes";
import { getHistoricalProvider } from "@/providers";

export const GET = createScheduleRoute(getHistoricalProvider);
