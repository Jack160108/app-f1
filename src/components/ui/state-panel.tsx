import type { ReactNode } from "react";

interface StatePanelProps {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
}

export function StatePanel({
  eyebrow,
  title,
  description,
  action,
  secondaryAction,
}: StatePanelProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <div className="border-line bg-surface relative w-full max-w-lg overflow-hidden rounded-3xl border p-8 text-center shadow-sm">
        <span
          aria-hidden="true"
          className="bg-accent absolute inset-x-0 top-0 h-1"
        />
        <span className="bg-accent-soft text-accent mx-auto flex size-12 items-center justify-center rounded-full">
          <FlagIcon />
        </span>
        <p className="text-accent mt-5 text-[11px] font-semibold tracking-[0.2em] uppercase">
          {eyebrow}
        </p>
        <h1 className="font-display text-ink mt-1 text-3xl font-bold tracking-tight">
          {title}
        </h1>
        <p className="text-muted mx-auto mt-3 max-w-sm text-sm">
          {description}
        </p>
        {action !== undefined || secondaryAction !== undefined ? (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {action}
            {secondaryAction}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FlagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M5 3v18" />
      <path d="M5 4h9l2 3h3v8h-3l-2-3H5" />
    </svg>
  );
}
