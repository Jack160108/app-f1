"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ChangeEvent } from "react";

import { useI18n } from "./i18n-provider";

interface RoundOption {
  round: number;
  name: string;
}

interface RoundSelectorProps {
  season: number;
  rounds: readonly RoundOption[];
  currentRound: number | null;
}

export function RoundSelector({
  season,
  rounds,
  currentRound,
}: RoundSelectorProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value;
    const href =
      value === ""
        ? `/seasons/${season}/standings`
        : `/seasons/${season}/standings?round=${value}`;
    startTransition(() => router.push(href));
  }

  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
      <label
        htmlFor="round-select"
        className="text-subtle text-xs font-semibold tracking-[0.16em] uppercase"
      >
        {t("standings.roundLabel")}
      </label>
      <div className="relative w-full sm:w-auto">
        <select
          id="round-select"
          aria-label={t("standings.roundAria")}
          value={currentRound === null ? "" : String(currentRound)}
          onChange={handleChange}
          disabled={isPending}
          className="border-line bg-surface text-ink hover:border-line-strong focus-visible:border-accent focus-visible:outline-accent w-full appearance-none rounded-lg border py-2 pr-9 pl-3 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 sm:w-56"
        >
          <option value="">{t("standings.endOfSeason")}</option>
          {rounds.map((round) => (
            <option key={round.round} value={round.round}>
              R{round.round} · {round.name}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="text-subtle pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {isPending ? t("standings.loadingRound") : ""}
      </span>
    </div>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
