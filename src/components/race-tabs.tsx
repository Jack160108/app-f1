"use client";

import { useState, type KeyboardEvent } from "react";

import type { QualifyingResult, RaceResult, SprintResult } from "@/domain";

import { QualifyingResultsTable } from "./qualifying-results-table";
import { RaceResultsTable } from "./race-results-table";

type RaceTabId = "race" | "qualifying" | "sprint";

interface RaceTab {
  id: RaceTabId;
  label: string;
}

interface RaceTabsProps {
  results: readonly RaceResult[];
  qualifying: readonly QualifyingResult[];
  sprint: readonly SprintResult[];
}

export function RaceTabs({ results, qualifying, sprint }: RaceTabsProps) {
  const [activeTab, setActiveTab] = useState<RaceTabId>("race");
  const tabs: RaceTab[] = [
    { id: "race", label: "Gara" },
    { id: "qualifying", label: "Qualifica" },
    ...(sprint.length > 0 ? [{ id: "sprint" as const, label: "Sprint" }] : []),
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
    document.getElementById(`results-tab-${nextTab.id}`)?.focus();
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label="Risultati della gara"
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
              id={`results-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`results-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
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
          id="results-panel-race"
          aria-labelledby="results-tab-race"
          tabIndex={0}
          hidden={activeTab !== "race"}
        >
          <RaceResultsTable
            results={results}
            caption="Risultati della gara"
            emptyMessage="Nessun risultato disponibile per questa gara."
          />
        </div>

        <div
          role="tabpanel"
          id="results-panel-qualifying"
          aria-labelledby="results-tab-qualifying"
          tabIndex={0}
          hidden={activeTab !== "qualifying"}
        >
          <QualifyingResultsTable results={qualifying} />
        </div>

        {sprint.length > 0 ? (
          <div
            role="tabpanel"
            id="results-panel-sprint"
            aria-labelledby="results-tab-sprint"
            tabIndex={0}
            hidden={activeTab !== "sprint"}
          >
            <RaceResultsTable
              results={sprint}
              caption="Risultati dello sprint"
              emptyMessage="Nessun risultato disponibile per lo sprint."
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
