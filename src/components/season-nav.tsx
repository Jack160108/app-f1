"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface SeasonNavProps {
  season: number;
  className?: string;
}

export function SeasonNav({ season, className }: SeasonNavProps) {
  const pathname = usePathname();
  const calendarHref = `/seasons/${season}`;
  const standingsHref = `${calendarHref}/standings`;
  const isStandings =
    pathname === standingsHref ||
    pathname.startsWith(`${standingsHref}/`) ||
    pathname.startsWith(`${calendarHref}/drivers/`) ||
    pathname.startsWith(`${calendarHref}/constructors/`);
  const isCalendar = pathname === calendarHref;

  const items = [
    { href: calendarHref, label: "Calendario", active: isCalendar },
    { href: standingsHref, label: "Classifiche", active: isStandings },
  ];

  return (
    <nav
      aria-label={`Sezioni della stagione ${season}`}
      className={`border-line bg-surface inline-flex w-fit items-center gap-1 rounded-full border p-1 shadow-sm ${className ?? ""}`}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={`focus-visible:outline-accent rounded-full px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
            item.active
              ? "bg-ink text-canvas shadow-sm"
              : "text-muted hover:bg-surface-muted hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
