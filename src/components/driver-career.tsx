import Link from "next/link";

import type { DriverCareer } from "@/domain";
import { DEFAULT_LOCALE, createTranslator, type Locale } from "@/lib/i18n";

import { SectionHeading } from "./ui/section-heading";
import { StatTile } from "./ui/stat-tile";

interface DriverCareerSectionProps {
  career: DriverCareer;
  locale?: Locale;
}

export function DriverCareerSection({
  career,
  locale = DEFAULT_LOCALE,
}: DriverCareerSectionProps) {
  const t = createTranslator(locale);
  const driverName = `${career.driver.firstName} ${career.driver.lastName}`;
  const range =
    career.firstSeason !== null && career.lastSeason !== null
      ? t("driver.careerDescription", {
          first: career.firstSeason,
          last: career.lastSeason,
        })
      : undefined;

  return (
    <section aria-labelledby="driver-career-title">
      <SectionHeading
        id="driver-career-title"
        eyebrow={t("driver.careerEyebrow")}
        title={t("driver.careerTitle")}
        description={range}
      />

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label={t("driver.careerSeasons")}
          value={career.totalSeasons}
          detail={t("driver.careerSeasonsDetail")}
        />
        <StatTile
          label={t("driver.careerRaces")}
          value={career.totalRaces}
          detail={t("driver.careerRacesDetail")}
        />
        <StatTile
          label={t("driver.careerWins")}
          value={career.totalWins}
          detail={t("driver.careerWinsDetail")}
        />
        <StatTile
          label={t("driver.careerPodiums")}
          value={career.totalPodiums}
          detail={t("driver.careerPodiumsDetail")}
        />
        <StatTile
          label={t("driver.careerPoles")}
          value={career.totalPoles}
          detail={t("driver.careerPolesDetail")}
        />
        <StatTile
          label={t("driver.careerFastestLaps")}
          value={career.totalFastestLaps}
          detail={t("driver.careerFastestLapsDetail")}
        />
      </dl>

      {career.seasons.length === 0 ? (
        <p className="text-muted mt-4 text-sm">{t("driver.careerEmpty")}</p>
      ) : (
        <div
          role="region"
          aria-label={t("driver.careerTableAria")}
          tabIndex={0}
          className="border-line bg-surface focus-visible:outline-accent mt-4 overflow-x-auto rounded-2xl border shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <table className="text-ink w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              {t("driver.careerTableCaption", { driver: driverName })}
            </caption>
            <thead className="border-line bg-surface-muted text-subtle border-b text-[11px] tracking-[0.08em] uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  {t("common.season")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {t("driver.careerRaces")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {t("driver.careerWins")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {t("driver.careerPodiums")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {t("driver.careerPoles")}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  {t("driver.careerFastestLaps")}
                </th>
              </tr>
            </thead>
            <tbody>
              {career.seasons.map((season) => (
                <tr
                  key={season.season}
                  className="border-line hover:bg-surface-muted/70 border-b transition-colors last:border-b-0"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/seasons/${season.season}/drivers/${career.driver.id}`}
                      className="text-ink hover:text-accent focus-visible:outline-accent rounded-sm font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {season.season}
                    </Link>
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {season.races}
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {season.wins}
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {season.podiums}
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {season.poles}
                  </td>
                  <td className="text-muted px-4 py-3 text-right tabular-nums">
                    {season.fastestLaps}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
