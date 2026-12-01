import type { Circuit } from "@/domain";

let raceDateFormatter: Intl.DateTimeFormat | null = null;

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

export function formatRaceDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return getRaceDateFormatter().format(date);
}

export function formatCircuitLocation(circuit: Circuit): string {
  return [circuit.locality, circuit.country]
    .filter((part): part is string => typeof part === "string" && part !== "")
    .join(", ");
}
