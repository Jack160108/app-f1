export function TableEmptyState({ message }: { message: string }) {
  return (
    <p
      className="border-line-strong bg-surface/60 text-muted rounded-2xl border border-dashed px-6 py-12 text-center text-sm"
      aria-live="polite"
    >
      {message}
    </p>
  );
}
