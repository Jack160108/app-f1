import type { Metadata } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";

import { FavoritesProvider } from "@/components/favorites-provider";
import { I18nProvider } from "@/components/i18n-provider";
import { SiteHeader } from "@/components/site-header";
import { createTranslator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

import "./globals.css";

export const instant = false;

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-barlow",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return {
    title: {
      default: "Pitwall",
      template: "%s · Pitwall",
    },
    description: t("meta.description"),
  };
}

const themeScript = `(function(){try{var stored=localStorage.getItem("pitwall-theme");var dark=stored==="dark"||(stored===null&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",dark);}catch(error){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const t = createTranslator(locale);

  return (
    <html
      lang={locale}
      className={`${inter.variable} ${barlowCondensed.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-canvas text-ink flex min-h-full flex-col">
        <a
          href="#main-content"
          className="bg-accent text-accent-contrast focus:outline-accent sr-only z-50 rounded-md px-4 py-2 text-sm font-semibold focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:outline-2 focus:outline-offset-2"
        >
          {t("footer.skip")}
        </a>
        <I18nProvider locale={locale}>
          <FavoritesProvider>
            <SiteHeader />
            <main
              id="main-content"
              tabIndex={-1}
              className="flex flex-1 flex-col"
            >
              {children}
            </main>
            <footer className="border-line border-t">
              <div className="text-muted mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p>{t("footer.tagline")}</p>
                <p>{t("footer.data")}</p>
              </div>
            </footer>
          </FavoritesProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
