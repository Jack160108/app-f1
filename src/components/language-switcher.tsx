"use client";

import { setLocaleAction } from "@/lib/locale-actions";
import { useI18n } from "./i18n-provider";
import { LOCALES, type Locale } from "@/lib/i18n";

const LABELS: Record<Locale, string> = {
  it: "IT",
  en: "EN",
};

export function LanguageSwitcher() {
  const { locale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("header.switchLanguage")}
      className="border-line inline-flex shrink-0 items-center rounded-full border p-0.5"
    >
      {LOCALES.map((item) => {
        const isActive = item === locale;
        return (
          <form key={item} action={setLocaleAction.bind(null, item)}>
            <button
              type="submit"
              lang={item}
              aria-pressed={isActive}
              disabled={isActive}
              aria-label={
                item === "it" ? t("header.italian") : t("header.english")
              }
              className={`focus-visible:outline-accent rounded-full px-2 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isActive
                  ? "bg-ink text-canvas"
                  : "text-muted hover:bg-surface-muted hover:text-ink"
              }`}
            >
              {LABELS[item]}
            </button>
          </form>
        );
      })}
    </div>
  );
}
