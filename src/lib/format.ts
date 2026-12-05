import type { Circuit, Driver, RaceSessionKind } from "@/domain";

let raceDateFormatter: Intl.DateTimeFormat | null = null;
let pointsFormatter: Intl.NumberFormat | null = null;
let timeFormatter: Intl.DateTimeFormat | null = null;
let birthDateFormatter: Intl.DateTimeFormat | null = null;

function getRaceDateFormatter(): Intl.DateTimeFormat {
  raceDateFormatter ??= new Intl.DateTimeFormat("it-IT", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return raceDateFormatter;
}

function getTimeFormatter(): Intl.DateTimeFormat {
  timeFormatter ??= new Intl.DateTimeFormat("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  });
  return timeFormatter;
}

function getBirthDateFormatter(): Intl.DateTimeFormat {
  birthDateFormatter ??= new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return birthDateFormatter;
}

function getPointsFormatter(): Intl.NumberFormat {
  pointsFormatter ??= new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: 2,
  });
  return pointsFormatter;
}

const RACE_STATUS_LABELS: Record<string, string> = {
  Finished: "Al traguardo",
  Retired: "Ritirato",
  Disqualified: "Squalificato",
  "Did not start": "Non partito",
  "Did not qualify": "Non qualificato",
  "Did not pre-qualify": "Non pre-qualificato",
  "Not classified": "Non classificato",
  Withdrawn: "Ritirato",
  Accident: "Incidente",
  Collision: "Collisione",
  Engine: "Motore",
  Gearbox: "Cambio",
  Brakes: "Freni",
  Suspension: "Sospensioni",
  Overheating: "Surriscaldamento",
  Puncture: "Foratura",
  "Spun off": "Testacoda",
  "Out of fuel": "Senza carburante",
  "Fuel system": "Impianto carburante",
  Electrical: "Impianto elettrico",
  Hydraulics: "Impianto idraulico",
  Mechanical: "Problema meccanico",
  Excluded: "Escluso",
  Underweight: "Sotto peso",
  Unknown: "Sconosciuto",
};

export function formatRaceDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return getRaceDateFormatter().format(date);
}

export function formatBirthDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return getBirthDateFormatter().format(date);
}

const SESSION_KIND_LABELS: Record<RaceSessionKind, string> = {
  practice: "Prove libere",
  qualifying: "Qualifica",
  sprint: "Sprint",
  sprintQualifying: "Qualifica sprint",
  sprintShootout: "Shootout sprint",
};

export function formatSessionKind(kind: RaceSessionKind): string {
  return SESSION_KIND_LABELS[kind];
}

export function formatRaceTime(
  date: string,
  time: string | null | undefined,
): string | null {
  if (time === null || time === undefined || time === "") {
    return null;
  }

  const parsed = new Date(`${date}T${time}`);
  if (Number.isNaN(parsed.getTime())) {
    return time.slice(0, 5);
  }

  return getTimeFormatter().format(parsed);
}

export function formatRaceStatus(status: string): string {
  const lapped = /^\+(\d+) Laps?$/.exec(status);
  if (lapped !== null) {
    const laps = Number(lapped[1]);
    return `+${laps} ${laps === 1 ? "giro" : "giri"}`;
  }

  return RACE_STATUS_LABELS[status] ?? status;
}

export function formatPoints(points: number): string {
  return getPointsFormatter().format(points);
}

export function formatDriverName(driver: Driver): string {
  return `${driver.firstName} ${driver.lastName}`;
}

export function formatCircuitLocation(circuit: Circuit): string {
  return [circuit.locality, circuit.country]
    .filter((part): part is string => typeof part === "string" && part !== "")
    .join(", ");
}
