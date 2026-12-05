import Link from "next/link";
import { Suspense } from "react";

import { SiteNav } from "./site-nav";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="border-line/80 bg-surface/85 sticky top-0 z-20 border-b backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <Link
          href="/"
          aria-label="Pitwall, vai al calendario"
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

        <Suspense fallback={<SiteNavFallback />}>
          <SiteNav />
        </Suspense>

        <ThemeToggle />
      </div>
    </header>
  );
}

function SiteNavFallback() {
  return (
    <nav
      aria-label="Navigazione principale"
      className="ml-auto flex items-center gap-0.5 sm:gap-1"
    >
      <Link
        href="/"
        className="text-muted hidden rounded-full px-2 py-1.5 text-sm font-medium sm:inline-flex sm:px-3"
      >
        Calendario
      </Link>
      <Link
        href="/live"
        className="text-muted inline-flex rounded-full px-2 py-1.5 text-sm font-medium sm:px-3"
      >
        Live
      </Link>
    </nav>
  );
}
