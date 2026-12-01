"use client";

import Link from "next/link";

export default function SeasonError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
        Errore
      </p>
      <h1 className="mt-2 text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-white">
        Impossibile caricare il calendario
      </h1>
      <p className="mt-3 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        Il servizio dati non ha risposto correttamente. Controlla la connessione
        e riprova.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          Riprova
        </button>
        <Link
          href="/"
          className="rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold text-zinc-700 transition hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-600"
        >
          Torna al calendario
        </Link>
      </div>
    </div>
  );
}
