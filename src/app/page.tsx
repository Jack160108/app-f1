import { redirect } from "next/navigation";
import { connection } from "next/server";

import { StatePanel } from "@/components/ui/state-panel";
import { latestSeasonYear } from "@/lib/seasons";
import { getHistoricalProvider } from "@/providers";

export default async function Home() {
  await connection();

  const seasons = await getHistoricalProvider().getSeasons();
  const latestSeason = latestSeasonYear(seasons);

  if (latestSeason === null) {
    return (
      <StatePanel
        eyebrow="Dati non disponibili"
        title="Nessuna stagione disponibile"
        description="Non è stato possibile recuperare l’elenco delle stagioni. Riprova più tardi."
      />
    );
  }

  redirect(`/seasons/${latestSeason}`);
}
