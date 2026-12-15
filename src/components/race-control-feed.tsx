"use client";

import { useId, useMemo, useState } from "react";

import {
  EMPTY_RACE_CONTROL_FILTER,
  filterRaceControlEntries,
  getRaceControlFilterOptions,
  isRaceControlFilterActive,
  raceControlFlagClasses,
  type RaceControlEntry,
  type RaceControlFilter,
} from "@/lib/race-control";
import type { Locale } from "@/lib/i18n";

import { useI18n } from "./i18n-provider";

const LIMIT_OPTIONS = [50, 100, 200] as const;

interface RaceControlFeedProps {
  entries: ReadonlyArray<RaceControlEntry>;
  emptyMessage: string;
}

function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-GB" : "it-IT";
}

function formatTime(value: string, locale: Locale): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleTimeString(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function RaceControlFeed({
  entries,
  emptyMessage,
}: RaceControlFeedProps) {
  const { t, locale } = useI18n();
  const idPrefix = useId();
  const [filter, setFilter] = useState<RaceControlFilter>(
    EMPTY_RACE_CONTROL_FILTER,
  );

  const options = useMemo(() => getRaceControlFilterOptions(entries), [entries]);
  const filtered = useMemo(
    () => filterRaceControlEntries(entries, filter),
    [entries, filter],
  );
  const active = isRaceControlFilterActive(filter);

  if (entries.length === 0) {
    return (
      <div className="border-line bg-surface mt-3 rounded-2xl border p-4 shadow-sm">
        <p className="text-muted text-sm">{emptyMessage}</p>
      </div>
    );
  }

  const update = (patch: Partial<RaceControlFilter>): void => {
    setFilter((current) => ({ ...current, ...patch }));
  };

  const searchId = `${idPrefix}-search`;
  const categoryId = `${idPrefix}-category`;
  const flagId = `${idPrefix}-flag`;
  const driverId = `${idPrefix}-driver`;
  const limitId = `${idPrefix}-limit`;

  const selectClass =
    "border-line bg-background text-ink focus-visible:outline-accent w-full rounded-lg border px-2.5 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2";
  const labelClass =
    "text-subtle flex min-w-36 flex-1 flex-col gap-1 text-[10px] font-semibold tracking-[0.08em] uppercase";

  return (
    <div className="border-line bg-surface mt-3 rounded-2xl border p-4 shadow-sm">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className={`${labelClass} sm:col-span-2 lg:col-span-1`} htmlFor={searchId}>
          <span>{t("raceControl.search")}</span>
          <input
            id={searchId}
            type="search"
            value={filter.query}
            onChange={(event) => update({ query: event.target.value })}
            placeholder={t("raceControl.searchPlaceholder")}
            className={selectClass}
          />
        </label>

        <label className={labelClass} htmlFor={categoryId}>
          <span>{t("raceControl.category")}</span>
          <select
            id={categoryId}
            value={filter.category}
            onChange={(event) => update({ category: event.target.value })}
            className={selectClass}
          >
            <option value="">{t("raceControl.all")}</option>
            {options.categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className={labelClass} htmlFor={flagId}>
          <span>{t("raceControl.flag")}</span>
          <select
            id={flagId}
            value={filter.flag}
            onChange={(event) => update({ flag: event.target.value })}
            className={selectClass}
          >
            <option value="">{t("raceControl.all")}</option>
            {options.flags.map((flag) => (
              <option key={flag} value={flag}>
                {flag}
              </option>
            ))}
          </select>
        </label>

        {options.drivers.length > 0 ? (
          <label className={labelClass} htmlFor={driverId}>
            <span>{t("raceControl.driver")}</span>
            <select
              id={driverId}
              value={filter.driver}
              onChange={(event) => update({ driver: event.target.value })}
              className={selectClass}
            >
              <option value="">{t("raceControl.all")}</option>
              {options.drivers.map((driver) => (
                <option key={driver} value={driver}>
                  {driver}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className={labelClass} htmlFor={limitId}>
          <span>{t("raceControl.limit")}</span>
          <select
            id={limitId}
            value={filter.limit === null ? "" : String(filter.limit)}
            onChange={(event) =>
              update({
                limit:
                  event.target.value === ""
                    ? null
                    : Number(event.target.value),
              })
            }
            className={selectClass}
          >
            <option value="">{t("raceControl.all")}</option>
            {LIMIT_OPTIONS.map((limit) => (
              <option key={limit} value={limit}>
                {t("raceControl.limitLast", { count: limit })}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p
          className="text-muted text-xs tabular-nums"
          aria-live="polite"
          aria-atomic="true"
        >
          {t("raceControl.count", {
            shown: filtered.length,
            total: entries.length,
          })}
        </p>
        {active ? (
          <button
            type="button"
            onClick={() => setFilter(EMPTY_RACE_CONTROL_FILTER)}
            className="border-line text-ink hover:bg-surface-muted focus-visible:outline-accent rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {t("raceControl.clear")}
          </button>
        ) : null}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label={t("raceControl.aria")}
        className="mt-3 max-h-64 space-y-3 overflow-y-auto"
      >
        {filtered.length === 0 ? (
          <p className="text-muted text-sm">{t("raceControl.noMatches")}</p>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="border-line text-ink border-b pb-3 text-sm last:border-0 last:pb-0"
            >
              <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
                {entry.lap !== null ? (
                  <span className="font-mono tabular-nums">
                    {t("live.lapShort", { lap: entry.lap })}
                  </span>
                ) : null}
                {entry.category !== null ? (
                  <span className="bg-surface-muted rounded-full px-1.5 py-0.5 font-semibold uppercase">
                    {entry.category}
                  </span>
                ) : null}
                {entry.flag !== null ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-semibold uppercase ${raceControlFlagClasses(entry.flag)}`}
                  >
                    {entry.flag}
                  </span>
                ) : null}
                {entry.scope !== null ? <span>{entry.scope}</span> : null}
                {entry.sector !== null ? <span>S{entry.sector}</span> : null}
                {entry.status !== null ? <span>{entry.status}</span> : null}
                {entry.driver !== null ? (
                  <span className="font-semibold">{entry.driver}</span>
                ) : null}
                {entry.date !== null ? (
                  <span className="tabular-nums">
                    {formatTime(entry.date, locale)}
                  </span>
                ) : null}
              </p>
              <p className="mt-1">{entry.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
