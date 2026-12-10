"use client";

import { useFavorites } from "./favorites-provider";
import { useI18n } from "./i18n-provider";

import type { Favorite } from "@/lib/favorites";

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3.5 2.7 5.5 6 .9-4.35 4.24 1.03 6-5.38-2.83-5.38 2.83 1.03-6L3.3 9.9l6-.9Z" />
    </svg>
  );
}

export function FavoriteButton({
  favorite,
  className = "",
}: {
  favorite: Favorite;
  className?: string;
}) {
  const { t } = useI18n();
  const { ready, isFavorite, toggle } = useFavorites();
  const active = isFavorite(favorite.kind, favorite.id);
  const label = active
    ? t("favorites.remove", { name: favorite.label })
    : t("favorites.add", { name: favorite.label });

  return (
    <button
      type="button"
      onClick={() => toggle(favorite)}
      disabled={!ready}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`focus-visible:outline-accent inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40 ${
        active
          ? "text-accent hover:text-accent-strong"
          : "text-subtle hover:text-ink"
      } ${className}`}
    >
      <StarIcon filled={active} />
    </button>
  );
}
