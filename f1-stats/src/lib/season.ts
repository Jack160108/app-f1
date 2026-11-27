// Anni selezionabili e utilità per leggere l'anno dall'URL.

export const YEARS = [2023, 2024, 2025, 2026] as const

/** Anno di default: quello corrente, limitato all'intervallo supportato. */
export function getDefaultYear(): number {
  const current = new Date().getFullYear()
  return Math.min(Math.max(current, YEARS[0]), YEARS[YEARS.length - 1])
}

/** Converte il parametro dell'URL in un anno valido, oppure null. */
export function parseYear(value: string | undefined): number | null {
  const year = Number(value)
  return (YEARS as readonly number[]).includes(year) ? year : null
}
