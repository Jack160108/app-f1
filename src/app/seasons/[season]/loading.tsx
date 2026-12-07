import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

const SKELETON_ROWS = 6;

export default async function SeasonLoading() {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-pulse">
        <div className="bg-line h-3 w-24 rounded" />
        <div className="bg-line mt-3 h-9 w-56 rounded" />
        <div className="bg-line mt-3 h-4 w-36 rounded" />

        <div className="border-line bg-surface mt-8 overflow-hidden rounded-2xl border">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="border-line flex items-center gap-4 border-b px-5 py-5 last:border-b-0"
            >
              <div className="bg-line size-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="bg-line h-4 w-2/3 rounded" />
                <div className="bg-line h-3 w-1/3 rounded" />
              </div>
              <div className="bg-line hidden h-4 w-28 rounded sm:block" />
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {t("loading.season")}
      </p>
    </div>
  );
}
