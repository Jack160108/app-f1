"use client";

import Link from "next/link";

import { FavoriteButton } from "./favorite-button";
import { useFavorites } from "./favorites-provider";
import { useI18n } from "./i18n-provider";

export function FavoritesSection({ season }: { season: number }) {
  const { t } = useI18n();
  const { favorites, ready } = useFavorites();

  if (!ready) {
    return null;
  }

  return (
    <section
      aria-labelledby="favorites-title"
      className="border-line bg-surface rounded-2xl border p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-accent text-[11px] font-semibold tracking-[0.2em] uppercase">
            {t("favorites.eyebrow")}
          </p>
          <h2
            id="favorites-title"
            className="text-ink mt-1 text-lg font-semibold"
          >
            {t("favorites.title")}
          </h2>
        </div>
        <p className="text-muted max-w-sm text-xs">
          {t("favorites.description")}
        </p>
      </div>

      {favorites.length === 0 ? (
        <p className="text-muted mt-3 text-sm">{t("favorites.empty")}</p>
      ) : (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((favorite) => {
            const href = `/seasons/${favorite.season}/${
              favorite.kind === "driver" ? "drivers" : "constructors"
            }/${favorite.id}`;

            return (
              <li
                key={`${favorite.kind}:${favorite.id}`}
                className="border-line bg-surface-muted/40 flex items-center gap-2 rounded-xl border px-3 py-2"
              >
                <Link
                  href={href}
                  className="focus-visible:outline-accent min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <span className="text-subtle block text-[10px] font-semibold tracking-[0.14em] uppercase">
                    {favorite.kind === "driver"
                      ? t("common.driver")
                      : t("common.team")}
                  </span>
                  <span className="text-ink block truncate text-sm font-medium">
                    {favorite.label}
                  </span>
                  {favorite.detail !== undefined ? (
                    <span className="text-muted block truncate text-xs">
                      {favorite.detail}
                    </span>
                  ) : null}
                </Link>
                <FavoriteButton favorite={favorite} />
              </li>
            );
          })}
        </ul>
      )}

      <p className="sr-only">{t("favorites.season", { season })}</p>
    </section>
  );
}
