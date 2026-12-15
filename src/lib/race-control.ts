export interface RaceControlEntry {
  id: string;
  date: string | null;
  lap: number | null;
  category: string | null;
  flag: string | null;
  scope: string | null;
  driver: string | null;
  sector: number | null;
  status: string | null;
  message: string;
}

export interface RaceControlFilter {
  category: string;
  flag: string;
  driver: string;
  query: string;
  limit: number | null;
}

export const EMPTY_RACE_CONTROL_FILTER: RaceControlFilter = {
  category: "",
  flag: "",
  driver: "",
  query: "",
  limit: null,
};

export interface RaceControlFilterOptions {
  categories: string[];
  flags: string[];
  drivers: string[];
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueSorted(values: ReadonlyArray<string | null>): string[] {
  const unique = new Map<string, string>();
  for (const value of values) {
    if (value === null) {
      continue;
    }
    const trimmed = value.trim();
    if (trimmed === "") {
      continue;
    }
    const key = normalize(trimmed);
    if (!unique.has(key)) {
      unique.set(key, trimmed);
    }
  }
  return [...unique.values()].sort((left, right) =>
    left.localeCompare(right),
  );
}

export function getRaceControlFilterOptions(
  entries: ReadonlyArray<RaceControlEntry>,
): RaceControlFilterOptions {
  return {
    categories: uniqueSorted(entries.map((entry) => entry.category)),
    flags: uniqueSorted(entries.map((entry) => entry.flag)),
    drivers: uniqueSorted(entries.map((entry) => entry.driver)),
  };
}

export function isRaceControlFilterActive(filter: RaceControlFilter): boolean {
  return (
    filter.category !== "" ||
    filter.flag !== "" ||
    filter.driver !== "" ||
    filter.query.trim() !== "" ||
    filter.limit !== null
  );
}

function matchesOption(value: string | null, selected: string): boolean {
  return selected === "" || normalize(value ?? "") === normalize(selected);
}

function searchableText(entry: RaceControlEntry): string {
  return normalize(
    [
      entry.message,
      entry.category,
      entry.flag,
      entry.scope,
      entry.driver,
      entry.status,
      entry.lap === null ? "" : `lap ${entry.lap}`,
    ]
      .filter((value): value is string => value !== null)
      .join(" "),
  );
}

export function filterRaceControlEntries(
  entries: ReadonlyArray<RaceControlEntry>,
  filter: RaceControlFilter,
): RaceControlEntry[] {
  const query = normalize(filter.query);
  const matched = entries.filter((entry) => {
    if (!matchesOption(entry.category, filter.category)) {
      return false;
    }
    if (!matchesOption(entry.flag, filter.flag)) {
      return false;
    }
    if (!matchesOption(entry.driver, filter.driver)) {
      return false;
    }
    if (query !== "" && !searchableText(entry).includes(query)) {
      return false;
    }
    return true;
  });

  return filter.limit === null ? matched : matched.slice(-filter.limit);
}

export function raceControlFlagClasses(flag: string): string {
  switch (flag.toLowerCase().replace(/[^a-z]/g, "")) {
    case "yellow":
    case "doubleyellow":
    case "sc":
    case "safetycar":
    case "vsc":
    case "vscending":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "red":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    case "green":
    case "allclear":
    case "clear":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "blue":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    case "black":
      return "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900";
    case "white":
      return "border border-line bg-white text-zinc-900 dark:bg-zinc-200 dark:text-zinc-900";
    case "chequered":
      return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200";
    default:
      return "bg-surface-muted text-muted";
  }
}
