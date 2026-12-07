"use client";

import Link from "next/link";

import { useI18n } from "@/components/i18n-provider";
import { StatePanel } from "@/components/ui/state-panel";

export default function SeasonError({ reset }: { reset: () => void }) {
  const { t } = useI18n();

  return (
    <StatePanel
      eyebrow={t("common.error")}
      title={t("error.seasonTitle")}
      description={t("error.dataServiceDescription")}
      action={
        <button
          type="button"
          onClick={reset}
          className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.retry")}
        </button>
      }
      secondaryAction={
        <Link
          href="/"
          className="border-line text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:outline-accent rounded-full border px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.backToCalendar")}
        </Link>
      }
    />
  );
}
