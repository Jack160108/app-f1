import type { ReactNode } from "react";

interface StatTileProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  className?: string;
  valueClassName?: string;
}

export function StatTile({
  label,
  value,
  detail,
  className,
  valueClassName,
}: StatTileProps) {
  return (
    <div
      className={`border-line bg-surface-muted/60 rounded-xl border px-3 py-2.5 ${className ?? ""}`}
    >
      <dt className="text-subtle text-[10px] font-semibold tracking-[0.14em] uppercase">
        {label}
      </dt>
      <dd
        className={`font-display text-ink mt-0.5 truncate text-lg leading-tight font-semibold tabular-nums ${valueClassName ?? ""}`}
      >
        {value}
        {detail !== undefined ? (
          <span className="text-subtle font-sans mt-0.5 block truncate text-[11px] font-normal normal-case">
            {detail}
          </span>
        ) : null}
      </dd>
    </div>
  );
}
