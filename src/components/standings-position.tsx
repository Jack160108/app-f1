interface StandingsPositionProps {
  position: number | null;
}

function positionClasses(position: number): string {
  switch (position) {
    case 1:
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case 2:
      return "bg-surface-muted text-muted ring-1 ring-line";
    case 3:
      return "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300";
    default:
      return "text-muted";
  }
}

export function StandingsPosition({ position }: StandingsPositionProps) {
  if (position === null) {
    return (
      <span className="text-subtle inline-flex h-7 min-w-7 items-center justify-center px-1.5">
        —
      </span>
    );
  }

  return (
    <span
      className={`font-display inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs font-bold tabular-nums ${positionClasses(position)}`}
    >
      {position}
    </span>
  );
}
