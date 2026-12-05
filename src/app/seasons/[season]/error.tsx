"use client";

import Link from "next/link";

import { StatePanel } from "@/components/ui/state-panel";

export default function SeasonError({ reset }: { reset: () => void }) {
  return (
    <StatePanel
      eyebrow="Errore"
      title="Impossibile caricare il calendario"
      description="Il servizio dati non ha risposto correttamente. Controlla la connessione e riprova."
      action={
        <button
          type="button"
          onClick={reset}
          className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Riprova
        </button>
      }
      secondaryAction={
        <Link
          href="/"
          className="border-line text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent rounded-full border px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Torna al calendario
        </Link>
      }
    />
  );
}
