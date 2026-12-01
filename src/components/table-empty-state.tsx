export function TableEmptyState({ message }: { message: string }) {
  return (
    <p
      className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400"
      aria-live="polite"
    >
      {message}
    </p>
  );
}
