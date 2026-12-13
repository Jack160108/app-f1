"use client";

import { useRouter } from "next/navigation";
import { useTransition, type ChangeEvent } from "react";

import type { Season } from "@/domain";
import { sortSeasonsDescending } from "@/lib/seasons";

import { useI18n } from "./i18n-provider";

interface SeasonSelectorProps {
  seasons: readonly Season[];
  currentSeason: number;
  target?: "calendar" | "standings" | "driver" | "constructor" | "compare";
  entityId?: string;
}

export function SeasonSelector({
  seasons,
  currentSeason,
  target = "calendar",
  entityId,
}: SeasonSelectorProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const options = sortSeasonsDescending(seasons);

  function buildHref(season: number): string {
    if (target === "standings") {
      return `/seasons/${season}/standings`;
    }
    if (target === "driver" && entityId !== undefined) {
      return `/seasons/${season}/drivers/${entityId}`;
    }
    if (target === "constructor" && entityId !== undefined) {
      return `/seasons/${season}/constructors/${entityId}`;
    }
    if (target === "compare" && entityId !== undefined) {
      return `/seasons/${season}/compare?drivers=${encodeURIComponent(entityId)}`;
    }
    return `/seasons/${season}`;
  }

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const season = Number(event.target.value);
    if (!Number.isInteger(season)) {
      return;
    }
    startTransition(() => router.push(buildHref(season)));
  }

  return (
    <div className="flex items-center gap-3">
      <label
        htmlFor="season-select"
        className="text-muted text-xs font-semibold tracking-[0.16em] uppercase"
      >
        {t("seasonSelector.label")}
      </label>
      <div className="relative">
        <select
          id="season-select"
          aria-label={t("seasonSelector.aria")}
          value={currentSeason}
          onChange={handleChange}
          disabled={isPending}
          className="border-line bg-surface text-ink hover:border-line-strong focus-visible:border-accent focus-visible:outline-accent w-28 appearance-none rounded-lg border py-2 pr-9 pl-3 text-sm font-semibold shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
        >
          {options.map((season) => (
            <option key={season.year} value={season.year}>
              {season.year}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="text-subtle pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {isPending ? t("seasonSelector.loading") : ""}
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
