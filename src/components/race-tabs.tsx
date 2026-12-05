"use client";

import { useState } from "react";

import type { QualifyingResult, RaceResult, SprintResult } from "@/domain";

import { QualifyingResultsTable } from "./qualifying-results-table";
import { RaceResultsTable } from "./race-results-table";
import { SectionHeading } from "./ui/section-heading";

interface RaceTabsProps {
  results: readonly RaceResult[];
  qualifying: readonly QualifyingResult[];
  sprint: readonly SprintResult[];
}

type TabId = "race" | "qualifying" | "sprint";

export function RaceTabs({ results, qualifying, sprint }: RaceTabsProps) {
  const tabs: { id: TabId; label: string }[] = [
    { id: "race", label: "Gara" },
    { id: "qualifying", label: "Qualifica" },
    ...(sprint.length > 0 ? [{ id: "sprint" as const, label: "Sprint" }] : []),
  ];
  const [activeTab, setActiveTab] = useState<TabId>("race");

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const currentIndex = tabs.findIndex((tab) => tab.id === activeTab);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = (currentIndex + direction + tabs.length) % tabs.length;
    const nextTab = tabs[nextIndex];

    setActiveTab(nextTab.id);
    document.getElementById(`results-tab-${nextTab.id}`)?.focus();
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Gara"
          title="Risultati"
          description="Gara, qualifica e sprint quando disponibili."
        />
        <div
          role="tablist"
          aria-label="Risultati della gara"
          onKeyDown={handleKeyDown}
          className="border-line bg-surface flex shrink-0 gap-1 overflow-x-auto rounded-full border p-1 shadow-sm"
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
                className={`focus-visible:outline-accent shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm ${
                  isActive
                    ? "bg-ink text-canvas shadow-sm"
                    : "text-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5">
        <div
          role="tabpanel"
          id="results-panel-race"
          aria-labelledby="results-tab-race"
          tabIndex={0}
          hidden={activeTab !== "race"}
          className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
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
          className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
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
            className="focus-visible:outline-accent focus-visible:outline-2 focus-visible:outline-offset-4"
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
