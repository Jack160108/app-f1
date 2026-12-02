import Link from "next/link";

import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/85 backdrop-blur dark:border-zinc-800/80 dark:bg-zinc-950/85">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-3 px-4 sm:h-16 sm:gap-4 sm:px-6">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-600"
        >
          <span
            aria-hidden="true"
            className="h-6 w-1.5 rounded-full bg-red-600 transition-all group-hover:h-7"
          />
          <span className="text-lg font-black tracking-[0.2em] text-zinc-900 uppercase dark:text-white">
            Pitwall
          </span>
        </Link>

        <nav
          aria-label="Navigazione principale"
          className="ml-auto flex items-center gap-1"
        >
          <Link
            href="/"
            className="rounded-full px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            Calendario
          </Link>
          <Link
            href="/live"
            className="rounded-full px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            Live
          </Link>
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
