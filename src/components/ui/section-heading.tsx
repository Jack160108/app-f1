import type { ReactNode } from "react";

interface SectionHeadingProps {
  id?: string;
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-3 ${className ?? ""}`}
    >
      <div className="min-w-0">
        {eyebrow !== undefined ? (
          <p className="text-accent text-[11px] font-semibold tracking-[0.18em] uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={id}
          className="font-display text-ink mt-1 text-xl font-bold tracking-tight sm:text-2xl"
        >
          {title}
        </h2>
        {description !== undefined ? (
          <p className="text-muted mt-1 max-w-2xl text-sm">{description}</p>
        ) : null}
      </div>
      {action !== undefined ? <div>{action}</div> : null}
    </div>
  );
}
