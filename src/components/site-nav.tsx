"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  {
    href: "/",
    label: "Calendario",
    hiddenOnMobile: true,
    match: (pathname: string) =>
      pathname === "/" || pathname.startsWith("/seasons"),
  },
  {
    href: "/live",
    label: "Live",
    hiddenOnMobile: false,
    match: (pathname: string) => pathname.startsWith("/live"),
  },
] as const;

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigazione principale"
      className="ml-auto flex items-center gap-0.5 sm:gap-1"
    >
      {links.map((link) => {
        const isActive = link.match(pathname);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={`${link.hiddenOnMobile ? "hidden sm:inline-flex" : "inline-flex"} focus-visible:outline-accent rounded-full px-2 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-3 ${
              isActive
                ? "bg-ink text-canvas shadow-sm"
                : "text-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
