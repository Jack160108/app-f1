"use client";

import { useState, type KeyboardEvent } from "react";

import type { DriverStanding, ConstructorStanding } from "@/domain";
import type { MessageKey } from "@/lib/i18n";

import { DriverStandingsTable } from "./driver-standings-table";
import { ConstructorStandingsTable } from "./constructor-standings-table";
import { useI18n } from "./i18n-provider";

type StandingsTabId = "drivers" | "constructors";

interface StandingsTab {
  id: StandingsTabId;
  labelKey: MessageKey;
}

interface StandingsTabsProps {
  drivers: readonly DriverStanding[];
  constructors: readonly ConstructorStanding[];
  season: number;
}

export function StandingsTabs({
  drivers,
  constructors,
  season,
}: StandingsTabsProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<StandingsTabId>("drivers");

  const tabs: StandingsTab[] = [
    { id: "drivers" as const, labelKey: "standings.tabDrivers" },
    { id: "constructors" as const, labelKey: "standings.tabConstructors" },
  ];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabs.findIndex((tab) => tab.id === activeTab);
    let nextIndex: number;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (currentIndex + 1) % tabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab.id);
    document.getElementById(`standings-tab-${nextTab.id}`)?.focus();
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <div
          role="tablist"
          aria-label={t("standings.tablist")}
          onKeyDown={handleKeyDown}
          className="border-line bg-surface flex w-fit gap-1 rounded-full border p-1 shadow-sm"
        >
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`standings-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                id={`standings-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`focus-visible:outline-accent shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm ${
                  isActive
                    ? "bg-ink text-canvas shadow-sm"
                    : "text-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5">
        <div
          role="tabpanel"
          id="standings-panel-drivers"
          aria-labelledby="standings-tab-drivers"
          tabIndex={0}
          hidden={activeTab !== "drivers"}
          className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <DriverStandingsTable drivers={drivers} season={season} />
        </div>

        <div
          role="tabpanel"
          id="standings-panel-constructors"
          aria-labelledby="standings-tab-constructors"
          tabIndex={0}
          hidden={activeTab !== "constructors"}
          className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <ConstructorStandingsTable
            constructors={constructors}
            season={season}
          />
        </div>
      </div>
    </div>
  );
}
