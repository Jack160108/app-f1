import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

const SKELETON_ROWS = 8;

export default async function StandingsLoading() {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
      <div className="animate-pulse">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="bg-line h-3 w-20 rounded" />
            <div className="bg-line mt-2 h-9 w-72 max-w-full rounded" />
            <div className="bg-line mt-3 h-4 w-56 max-w-full rounded" />
          </div>
          <div className="bg-line h-10 w-40 rounded-lg" />
        </div>

        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="bg-line h-10 w-56 rounded-full" />
          <div className="bg-line h-10 w-full rounded-lg sm:w-80" />
        </div>

        <div className="border-line mt-6 flex gap-4 border-b pb-3">
          <div className="bg-line h-5 w-16 rounded" />
          <div className="bg-line h-5 w-24 rounded" />
        </div>

        <div className="border-line bg-surface mt-5 overflow-hidden rounded-2xl border">
          <div className="border-line bg-surface-muted flex items-center gap-4 border-b px-4 py-3">
            <div className="bg-line h-3 w-10 rounded" />
            <div className="bg-line h-3 w-24 rounded" />
            <div className="bg-line h-3 w-28 rounded" />
            <div className="bg-line ml-auto h-3 w-12 rounded" />
          </div>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <div
              key={index}
              className="border-line flex items-center gap-4 border-b px-4 py-4 last:border-b-0"
            >
              <div className="bg-line h-7 w-7 shrink-0 rounded-md" />
              <div className="bg-line h-7 w-7 shrink-0 rounded-md" />
              <div className="bg-line h-4 w-40 max-w-[35%] rounded" />
              <div className="bg-line hidden h-4 w-28 rounded sm:block" />
              <div className="bg-line ml-auto h-4 w-12 rounded" />
            </div>
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {t("loading.standings")}
      </p>
    </div>
  );
}
