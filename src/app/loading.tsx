export default function HomeLoading() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16">
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-2 border-zinc-300 border-t-red-600 dark:border-zinc-700 dark:border-t-red-500"
      />
      <p role="status" className="text-sm text-zinc-500 dark:text-zinc-400">
        Caricamento in corso…
      </p>
    </div>
  );
}
