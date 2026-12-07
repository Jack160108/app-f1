"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useI18n } from "./i18n-provider";
import type { MessageKey } from "@/lib/i18n";

const links: ReadonlyArray<{
  href: string;
  labelKey: MessageKey;
  hiddenOnMobile: boolean;
  match: (pathname: string) => boolean;
}> = [
  {
    href: "/",
    labelKey: "nav.calendar",
    hiddenOnMobile: true,
    match: (pathname) => pathname === "/" || pathname.startsWith("/seasons"),
  },
  {
    href: "/live",
    labelKey: "nav.live",
    hiddenOnMobile: false,
    match: (pathname) => pathname.startsWith("/live"),
  },
];

export function SiteNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("nav.main")}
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
            {t(link.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
