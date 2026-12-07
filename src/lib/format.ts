import type { Circuit, Driver, RaceSessionKind } from "@/domain";
import { DEFAULT_LOCALE, translate, type Locale, type MessageKey } from "./i18n";

const INTL_LOCALES: Record<Locale, string> = {
  it: "it-IT",
  en: "en-GB",
};

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();

function getDateFormatter(
  locale: Locale,
  cacheKey: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}:${cacheKey}`;
  let formatter = dateFormatters.get(key);
  if (formatter === undefined) {
    formatter = new Intl.DateTimeFormat(INTL_LOCALES[locale], options);
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

function getRaceDateFormatter(locale: Locale): Intl.DateTimeFormat {
  return getDateFormatter(locale, "race", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getTimeFormatter(locale: Locale): Intl.DateTimeFormat {
  return getDateFormatter(locale, "time", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  });
}

function getBirthDateFormatter(locale: Locale): Intl.DateTimeFormat {
  return getDateFormatter(locale, "birth", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getPointsFormatter(locale: Locale): Intl.NumberFormat {
  let formatter = numberFormatters.get(locale);
  if (formatter === undefined) {
    formatter = new Intl.NumberFormat(INTL_LOCALES[locale], {
      maximumFractionDigits: 2,
    });
    numberFormatters.set(locale, formatter);
  }
  return formatter;
}

const RACE_STATUS_KEYS: Record<string, MessageKey> = {
  Finished: "status.finished",
  Retired: "status.retired",
  Disqualified: "status.disqualified",
  "Did not start": "status.didNotStart",
  "Did not qualify": "status.didNotQualify",
  "Did not pre-qualify": "status.didNotPreQualify",
  "Did not prequalify": "status.didNotPreQualify",
  "Not classified": "status.notClassified",
  Withdrawn: "status.withdrawn",
  Accident: "status.accident",
  Collision: "status.collision",
  "Collision damage": "status.collisionDamage",
  Engine: "status.engine",
  Gearbox: "status.gearbox",
  Brakes: "status.brakes",
  Suspension: "status.suspension",
  Overheating: "status.overheating",
  Puncture: "status.puncture",
  "Spun off": "status.spunOff",
  "Out of fuel": "status.outOfFuel",
  "Fuel system": "status.fuelSystem",
  "Fuel pressure": "status.fuelPressure",
  "Fuel leak": "status.fuelLeak",
  Electrical: "status.electrical",
  Electronics: "status.electronics",
  Hydraulics: "status.hydraulics",
  Mechanical: "status.mechanical",
  Excluded: "status.excluded",
  Underweight: "status.underweight",
  Unknown: "status.unknown",
  Lapped: "status.lappedRace",
  "Oil leak": "status.oilLeak",
  "Oil pressure": "status.oilPressure",
  Transmission: "status.transmission",
  Supercharger: "status.supercharger",
  Clutch: "status.clutch",
  Wheel: "status.wheel",
  Vibrations: "status.vibrations",
  Throttle: "status.throttle",
  Physical: "status.physical",
  Differential: "status.differential",
  Axle: "status.axle",
};

export function formatRaceDate(
  isoDate: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return getRaceDateFormatter(locale).format(date);
}

export function formatBirthDate(
  isoDate: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return getBirthDateFormatter(locale).format(date);
}

const SESSION_KIND_KEYS: Record<RaceSessionKind, MessageKey> = {
  practice: "session.practice",
  qualifying: "session.qualifying",
  sprint: "session.sprint",
  sprintQualifying: "session.sprintQualifying",
  sprintShootout: "session.sprintShootout",
};

export function formatSessionKind(
  kind: RaceSessionKind,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return translate(locale, SESSION_KIND_KEYS[kind]);
}

const SESSION_NAME_KEYS: Record<string, MessageKey> = {
  "First Practice": "session.firstPractice",
  "Second Practice": "session.secondPractice",
  "Third Practice": "session.thirdPractice",
  "Practice 1": "session.firstPractice",
  "Practice 2": "session.secondPractice",
  "Practice 3": "session.thirdPractice",
  Qualifying: "session.qualifying",
  "Sprint Qualifying": "session.sprintQualifying",
  "Sprint Shootout": "session.sprintShootout",
  Sprint: "session.sprint",
  Race: "session.race",
};

export function formatSessionName(
  name: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const key = SESSION_NAME_KEYS[name.trim()];
  return key === undefined ? name : translate(locale, key);
}

export function formatRaceTime(
  date: string,
  time: string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  if (time === null || time === undefined || time === "") {
    return null;
  }

  const parsed = new Date(`${date}T${time}`);
  if (Number.isNaN(parsed.getTime())) {
    return time.slice(0, 5);
  }

  return getTimeFormatter(locale).format(parsed);
}

export function formatRaceStatus(
  status: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const lapped = /^\+(\d+) Laps?$/.exec(status);
  if (lapped !== null) {
    const laps = Number(lapped[1]);
    return translate(locale, "status.lapped", {
      laps,
      unit: translate(locale, laps === 1 ? "common.lap" : "common.laps"),
    });
  }

  const key = RACE_STATUS_KEYS[status];
  return key === undefined ? status : translate(locale, key);
}

export function formatPoints(
  points: number,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return getPointsFormatter(locale).format(points);
}

const NATIONALITY_NAMES_IT: Record<string, string> = {
  American: "Statunitense",
  "American-Italian": "Italo-americano",
  Argentine: "Argentino",
  "Argentine-Italian": "Italo-argentino",
  Australian: "Australiano",
  Austrian: "Austriaco",
  Belgian: "Belga",
  "Belgian-Italian": "Italo-belga",
  Brazilian: "Brasiliano",
  "Brazilian-Italian": "Italo-brasiliano",
  British: "Britannico",
  "British-Italian": "Italo-britannico",
  Canadian: "Canadese",
  Chilean: "Cileno",
  Chinese: "Cinese",
  Colombian: "Colombiano",
  Czech: "Ceco",
  Danish: "Danese",
  Dutch: "Olandese",
  "East German": "Tedesco orientale",
  Emirati: "Emiratino",
  Finnish: "Finlandese",
  French: "Francese",
  "French-Italian": "Italo-francese",
  German: "Tedesco",
  "German-Italian": "Italo-tedesco",
  Hungarian: "Ungherese",
  Indian: "Indiano",
  Indonesian: "Indonesiano",
  Irish: "Irlandese",
  Italian: "Italiano",
  Japanese: "Giapponese",
  Liechtensteiner: "Liechtensteinese",
  Malaysian: "Malese",
  Mexican: "Messicano",
  Monegasque: "Monegasco",
  "New Zealander": "Neozelandese",
  Polish: "Polacco",
  Portuguese: "Portoghese",
  Rhodesian: "Rhodesiano",
  Russian: "Russo",
  "South African": "Sudafricano",
  Spanish: "Spagnolo",
  "Spanish-Italian": "Italo-spagnolo",
  Swedish: "Svedese",
  Swiss: "Svizzero",
  "Swiss-Italian": "Italo-svizzero",
  Thai: "Thailandese",
  Turkish: "Turco",
  Uruguayan: "Uruguaiano",
  Venezuelan: "Venezuelano",
};

const COUNTRY_NAMES_IT: Record<string, string> = {
  America: "Stati Uniti",
  USA: "Stati Uniti",
  "United States": "Stati Uniti",
  "United States of America": "Stati Uniti",
  UK: "Regno Unito",
  "United Kingdom": "Regno Unito",
  "Great Britain": "Regno Unito",
  Britain: "Regno Unito",
  UAE: "Emirati Arabi Uniti",
  "United Arab Emirates": "Emirati Arabi Uniti",
  Bahrain: "Bahrein",
  "Saudi Arabia": "Arabia Saudita",
  Azerbaijan: "Azerbaigian",
  Italy: "Italia",
  Spain: "Spagna",
  Belgium: "Belgio",
  France: "Francia",
  Netherlands: "Paesi Bassi",
  Hungary: "Ungheria",
  Japan: "Giappone",
  Mexico: "Messico",
  Brazil: "Brasile",
  Germany: "Germania",
  Turkey: "Turchia",
  China: "Cina",
  Korea: "Corea",
  "South Korea": "Corea del Sud",
  Portugal: "Portogallo",
  Switzerland: "Svizzera",
  Sweden: "Svezia",
  "South Africa": "Sudafrica",
  Morocco: "Marocco",
  Denmark: "Danimarca",
  Finland: "Finlandia",
  Ireland: "Irlanda",
  Poland: "Polonia",
  Luxembourg: "Lussemburgo",
  "East Germany": "Germania Est",
  "Czech Republic": "Repubblica Ceca",
  Czechia: "Repubblica Ceca",
  Slovakia: "Slovacchia",
  Slovenia: "Slovenia",
  Croatia: "Croazia",
  Egypt: "Egitto",
  Cyprus: "Cipro",
  Greece: "Grecia",
  Thailand: "Thailandia",
  Philippines: "Filippine",
  "New Zealand": "Nuova Zelanda",
  Chile: "Cile",
  Peru: "Perù",
  "Puerto Rico": "Porto Rico",
  "Dominican Republic": "Repubblica Dominicana",
  Jamaica: "Giamaica",
  Algeria: "Algeria",
  Tunisia: "Tunisia",
  Libya: "Libia",
  Zimbabwe: "Zimbabwe",
  Rhodesia: "Rhodesia",
  Scotland: "Scozia",
  Wales: "Galles",
  England: "Inghilterra",
};

function localizeLookup(
  value: string | null | undefined,
  locale: Locale,
  names: Record<string, string>,
): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  if (locale !== "it") {
    return trimmed;
  }
  return names[trimmed] ?? trimmed;
}

export function formatNationality(
  nationality: string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  return localizeLookup(nationality, locale, NATIONALITY_NAMES_IT);
}

export function formatCountry(
  country: string | null | undefined,
  locale: Locale = DEFAULT_LOCALE,
): string | null {
  return localizeLookup(country, locale, COUNTRY_NAMES_IT);
}

export function formatDriverName(driver: Driver): string {
  return `${driver.firstName} ${driver.lastName}`;
}

export function formatCircuitLocation(
  circuit: Circuit,
  locale: Locale = DEFAULT_LOCALE,
): string {
  return [circuit.locality, formatCountry(circuit.country, locale)]
    .filter((part): part is string => typeof part === "string" && part !== "")
    .join(", ");
}
