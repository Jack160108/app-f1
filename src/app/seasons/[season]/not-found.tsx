import Link from "next/link";

import { StatePanel } from "@/components/ui/state-panel";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export default async function SeasonNotFound() {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <StatePanel
      eyebrow="404"
      title={t("notFound.seasonTitle")}
      description={t("notFound.seasonDescription")}
      action={
        <Link
          href="/"
          className="bg-accent text-accent-contrast hover:bg-accent-strong focus-visible:outline-accent rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {t("common.goToCalendar")}
        </Link>
      }
    />
  );
}
