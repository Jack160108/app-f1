import { redirect } from "next/navigation";
import { connection } from "next/server";

import { latestSeasonYear } from "@/lib/seasons";
import { getHistoricalProvider } from "@/providers";

export default async function Home() {
  await connection();

  const seasons = await getHistoricalProvider().getSeasons();
  const latestSeason = latestSeasonYear(seasons);

  if (latestSeason === null) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
          Nessuna stagione disponibile
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
          Non è stato possibile recuperare l’elenco delle stagioni. Riprova più
          tardi.
        </p>
      </div>
    );
  }

  redirect(`/seasons/${latestSeason}`);
}
