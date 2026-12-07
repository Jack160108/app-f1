import { redirect } from "next/navigation";
import { connection } from "next/server";

import { StatePanel } from "@/components/ui/state-panel";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { latestSeasonYear } from "@/lib/seasons";
import { getHistoricalProvider } from "@/providers";

export default async function Home() {
  await connection();

  const locale = await getLocale();
  const t = createTranslator(locale);
  const seasons = await getHistoricalProvider().getSeasons();
  const latestSeason = latestSeasonYear(seasons);

  if (latestSeason === null) {
    return (
      <StatePanel
        eyebrow={t("home.noSeasonsEyebrow")}
        title={t("home.noSeasonsTitle")}
        description={t("home.noSeasonsDescription")}
      />
    );
  }

  redirect(`/seasons/${latestSeason}`);
}
