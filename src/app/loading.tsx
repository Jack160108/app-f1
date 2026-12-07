import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export default async function HomeLoading() {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16">
      <span
        aria-hidden="true"
        className="border-line-strong border-t-accent size-8 animate-spin rounded-full border-2"
      />
      <p role="status" className="text-muted text-sm">
        {t("loading.home")}
      </p>
    </div>
  );
}
