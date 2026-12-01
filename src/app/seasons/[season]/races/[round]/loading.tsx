const SKELETON_ROWS = 8;

export default function RaceLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-pulse">
        <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-6 h-3 w-28 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-9 w-2/3 max-w-md rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-4 w-1/2 max-w-sm rounded bg-zinc-200 dark:bg-zinc-800" />

        <div className="mt-8 flex gap-4 border-b border-zinc-200 pb-3 dark:border-zinc-800">
          <div className="h-5 w-14 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-zinc-100 px-5 py-4 last:border-b-0 dark:border-zinc-800"
            >
              <div className="size-6 shrink-0 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-4 flex-1 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="hidden h-4 w-32 rounded bg-zinc-200 sm:block dark:bg-zinc-800" />
              <div className="h-4 w-16 rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        Caricamento dei risultati
      </p>
    </div>
  );
}
