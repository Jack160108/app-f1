import type { Circuit, Driver } from "@/domain";

let raceDateFormatter: Intl.DateTimeFormat | null = null;
let pointsFormatter: Intl.NumberFormat | null = null;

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
