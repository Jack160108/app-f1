"use client";

import Link from "next/link";
import { Suspense } from "react";

import { LanguageSwitcher } from "./language-switcher";
import { SearchPalette } from "./search-palette";
import { SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";
import { useI18n } from "./i18n-provider";

export function SiteHeader() {
  const { t } = useI18n();

  return (
    <header className="border-line/80 bg-surface/85 sticky top-0 z-20 border-b backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <Link
          href="/"
          aria-label={t("header.homeLabel")}
          className="group focus-visible:outline-accent inline-flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 sm:gap-2.5"
        >
          <span
            aria-hidden="true"
            className="bg-accent h-5 w-1 rounded-full transition-all group-hover:h-6 sm:h-6 sm:w-1.5 sm:group-hover:h-7"
          />
          <span className="font-display text-ink text-base font-bold tracking-[0.18em] uppercase sm:text-lg sm:tracking-[0.2em]">
            Pitwall
          </span>
        </Link>

        <SearchPalette />

        <Suspense fallback={<SiteNavFallback />}>
          <SiteNav />
        </Suspense>

        <LanguageSwitcher />
        <ThemeToggle />
      </div>
    </header>
  );
}

function SiteNavFallback() {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("nav.main")}
      className="ml-auto flex items-center gap-0.5 sm:gap-1"
    >
      <Link
        href="/"
        className="text-muted hidden rounded-full px-2 py-1.5 text-sm font-medium sm:inline-flex sm:px-3"
      >
        {t("nav.calendar")}
      </Link>
      <Link
        href="/live"
        className="text-muted inline-flex rounded-full px-2 py-1.5 text-sm font-medium sm:px-3"
      >
        {t("nav.live")}
      </Link>
    </nav>
  );
}
