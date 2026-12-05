/**
 * Minimal i18n layer. Italian is the default (and only) locale for now.
 * Add a new dictionary to `dictionaries` and a value to `LOCALES` to enable
 * another language without touching component code.
 */
export const LOCALES = ["it"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "it";

const it = {
  common: {
    season: "Stagione",
    round: "Round",
    calendar: "Calendario",
    standings: "Classifiche",
    backToSeason: "Stagione",
    race: "Gara",
    date: "Data",
    position: "Pos.",
    points: "Punti",
    status: "Stato",
    time: "Tempo",
    driver: "Pilota",
    constructor: "Costruttore",
    nationality: "Nazionalità",
    noData: "Nessun dato disponibile.",
    wikipedia: "Scheda Wikipedia",
  },
  driver: {
    eyebrow: "Pilota",
    resultsTitle: "Risultati della stagione",
    empty: "Nessun risultato per questo pilota in questa stagione.",
    number: "Numero",
    code: "Codice",
    born: "Nato il",
    seasonSummary: "Stagione",
  },
  constructor: {
    eyebrow: "Costruttore",
    resultsTitle: "Risultati della stagione",
    empty: "Nessun risultato per questo costruttore in questa stagione.",
    bestResult: "Miglior risultato",
    drivers: "Piloti",
  },
} as const;

export type Messages = typeof it;

const dictionaries: Record<Locale, Messages> = { it };

export function getMessages(locale: Locale = DEFAULT_LOCALE): Messages {
  return dictionaries[locale];
}

export const messages = getMessages();
