const SKELETON_ROWS = 6;

export default function SeasonLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-pulse">
        <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-9 w-56 rounded bg-zinc-200 dark:bg-zinc-800" />
        <div className="mt-3 h-4 w-36 rounded bg-zinc-200 dark:bg-zinc-800" />

        <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 border-b border-zinc-100 px-5 py-5 last:border-b-0 dark:border-zinc-800"
            >
              <div className="size-10 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-3 w-1/3 rounded bg-zinc-200 dark:bg-zinc-800" />
              </div>
              <div className="hidden h-4 w-28 rounded bg-zinc-200 sm:block dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        Caricamento del calendario
      </p>
    </div>
  );
}
