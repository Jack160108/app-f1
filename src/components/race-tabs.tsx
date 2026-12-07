"use client";

import { useState } from "react";

import type { QualifyingResult, RaceResult, SprintResult } from "@/domain";

import { QualifyingResultsTable } from "./qualifying-results-table";
import { RaceResultsTable } from "./race-results-table";
import { SectionHeading } from "./ui/section-heading";
import { useI18n } from "./i18n-provider";
import type { MessageKey } from "@/lib/i18n";

interface RaceTabsProps {
  results: readonly RaceResult[];
  qualifying: readonly QualifyingResult[];
  sprint: readonly SprintResult[];
}

type TabId = "race" | "qualifying" | "sprint";

export function RaceTabs({ results, qualifying, sprint }: RaceTabsProps) {
  const { t } = useI18n();
  const tabs: { id: TabId; labelKey: MessageKey }[] = [
    { id: "race", labelKey: "raceTabs.race" },
    { id: "qualifying", labelKey: "raceTabs.qualifying" },
    ...(sprint.length > 0
      ? [{ id: "sprint" as const, labelKey: "raceTabs.sprint" as const }]
      : []),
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
          eyebrow={t("raceTabs.eyebrow")}
          title={t("raceTabs.title")}
          description={t("raceTabs.description")}
        />
        <div
          role="tablist"
          aria-label={t("raceTabs.aria")}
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
                {t(tab.labelKey)}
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
            caption={t("raceTabs.raceCaption")}
            emptyMessage={t("raceTabs.raceEmpty")}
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
              caption={t("raceTabs.sprintCaption")}
              emptyMessage={t("raceTabs.sprintEmpty")}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
