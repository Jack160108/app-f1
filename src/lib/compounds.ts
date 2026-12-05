export function compoundClasses(compound: string | null): string {
  switch ((compound ?? "").toUpperCase()) {
    case "SOFT":
      return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300";
    case "MEDIUM":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300";
    case "HARD":
      return "bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200";
    case "INTERMEDIATE":
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
    case "WET":
      return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300";
    default:
      return "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";
  }
}
