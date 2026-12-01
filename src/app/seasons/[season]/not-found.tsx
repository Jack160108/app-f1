import Link from "next/link";

export default function SeasonNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <p className="text-xs font-semibold tracking-[0.2em] text-red-600 uppercase dark:text-red-500">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold text-zinc-900 sm:text-3xl dark:text-white">
        Stagione non trovata
      </h1>
      <p className="mt-3 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
        La stagione richiesta non esiste oppure non ha gare in calendario.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        Vai al calendario
      </Link>
    </div>
  );
}
