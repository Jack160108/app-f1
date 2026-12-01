"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ChangeEvent } from "react";

import type { Season } from "@/domain";
import { sortSeasonsDescending } from "@/lib/seasons";

interface SeasonSelectorProps {
  seasons: readonly Season[];
  currentSeason: number;
}

export function SeasonSelector({
  seasons,
  currentSeason,
}: SeasonSelectorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const options = sortSeasonsDescending(seasons);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const season = Number(event.target.value);
    if (!Number.isInteger(season)) {
      return;
    }
    startTransition(() => router.push(`/seasons/${season}`));
  }

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="season-select"
        className="text-xs font-semibold tracking-[0.16em] text-zinc-500 uppercase dark:text-zinc-400"
      >
        Stagione
      </label>
      <div className="relative">
        <select
          id="season-select"
          aria-label="Seleziona stagione"
          value={currentSeason}
          onChange={handleChange}
          disabled={isPending}
          className="w-28 appearance-none rounded-lg border border-zinc-300 bg-white py-2 pr-9 pl-3 text-sm font-semibold text-zinc-900 transition focus-visible:border-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
        >
          {options.map((season) => (
            <option key={season.year} value={season.year}>
              {season.year}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-zinc-400" />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {isPending ? "Caricamento della stagione" : ""}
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
