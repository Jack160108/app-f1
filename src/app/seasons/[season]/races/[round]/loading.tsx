import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

const SKELETON_ROWS = 8;

export default async function RaceLoading() {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-pulse">
        <div className="bg-line h-4 w-32 rounded" />
        <div className="bg-line mt-6 h-3 w-28 rounded" />
        <div className="bg-line mt-3 h-9 w-2/3 max-w-md rounded" />
        <div className="bg-line mt-3 h-4 w-1/2 max-w-sm rounded" />

        <div className="border-line mt-8 flex gap-4 border-b pb-3">
          <div className="bg-line h-5 w-14 rounded" />
          <div className="bg-line h-5 w-20 rounded" />
          <div className="bg-line h-5 w-16 rounded" />
        </div>

        <div className="border-line bg-surface mt-6 overflow-hidden rounded-2xl border">
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="border-line flex items-center gap-4 border-b px-5 py-4 last:border-b-0"
            >
              <div className="bg-line size-6 shrink-0 rounded" />
              <div className="bg-line h-4 flex-1 rounded" />
              <div className="bg-line hidden h-4 w-32 rounded sm:block" />
              <div className="bg-line h-4 w-16 rounded" />
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {t("loading.race")}
      </p>
    </div>
  );
}
