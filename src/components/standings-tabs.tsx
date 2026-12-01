"use client";

import { useState, type KeyboardEvent } from "react";

import type { DriverStanding, ConstructorStanding } from "@/domain";

import { DriverStandingsTable } from "./driver-standings-table";
import { ConstructorStandingsTable } from "./constructor-standings-table";

type StandingsTabId = "drivers" | "constructors";

interface StandingsTab {
  id: StandingsTabId;
  label: string;
}

interface StandingsTabsProps {
  drivers: readonly DriverStanding[];
  constructors: readonly ConstructorStanding[];
}

export function StandingsTabs({
  drivers,
  constructors,
}: StandingsTabsProps) {
  const [activeTab, setActiveTab] = useState<StandingsTabId>("drivers");

  const tabs: StandingsTab[] = [
    { id: "drivers" as const, label: "Piloti" },
    { id: "constructors" as const, label: "Costruttori" },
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
    <div className="mt-6">
      <div
        role="tablist"
        aria-label="Classifica"
        onKeyDown={handleKeyDown}
        className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              id={`standings-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px rounded-t-lg border-b-2 px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
                isActive
                  ? "border-red-600 text-zinc-900 dark:text-white"
                  : "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <div
          role="tabpanel"
          aria-labelledby="standings-tab-drivers"
          tabIndex={0}
          hidden={activeTab !== "drivers"}
        >
          <DriverStandingsTable drivers={drivers} />
        </div>

        <div
          role="tabpanel"
          aria-labelledby="standings-tab-constructors"
          tabIndex={0}
          hidden={activeTab !== "constructors"}
        >
          <ConstructorStandingsTable constructors={constructors} />
        </div>
      </div>
    </div>
  );
}