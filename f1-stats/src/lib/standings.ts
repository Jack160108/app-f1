// Unisce i dati di /championship_* (posizioni e punti) con /drivers (nomi e colori).
// Le classifiche contengono solo il numero del pilota o il nome della squadra:
// per mostrare una tabella leggibile servono le informazioni dell'anagrafica.

import type { Driver, DriverStanding, TeamStanding } from '../types/f1'

const FALLBACK_COLOUR = '#8d939e'

// L'API dà i colori senza "#" (es. "3671C6"): lo aggiungiamo qui.
const toColour = (hex?: string | null) => (hex ? `#${hex}` : FALLBACK_COLOUR)

export interface DriverRow {
  position: number
  number: number
  name: string
  team: string
  colour: string
  points: number
  gained: number // punti guadagnati in questa gara
}

export interface TeamRow {
  position: number
  name: string
  colour: string
  points: number
  gained: number
}

export function buildDriverRows(standings: DriverStanding[], roster: Driver[]): DriverRow[] {
  const byNumber = new Map(roster.map((d) => [d.driver_number, d]))

  return standings
    .map((s) => {
      const info = byNumber.get(s.driver_number)
      const points = s.points_current ?? 0
      return {
        position: s.position_current ?? Number.MAX_SAFE_INTEGER,
        number: s.driver_number,
        name: info?.full_name ?? `Pilota #${s.driver_number}`,
        team: info?.team_name ?? '',
        colour: toColour(info?.team_colour),
        points,
        gained: points - (s.points_start ?? points),
      }
    })
    .sort((a, b) => a.position - b.position)
}

export function buildTeamRows(standings: TeamStanding[], roster: Driver[]): TeamRow[] {
  // Il colore di una squadra è quello dei suoi piloti.
  const colourByTeam = new Map<string, string>()
  for (const d of roster) colourByTeam.set(d.team_name, toColour(d.team_colour))

  return standings
    .map((s) => {
      const points = s.points_current ?? 0
      return {
        position: s.position_current ?? Number.MAX_SAFE_INTEGER,
        name: s.team_name,
        colour: colourByTeam.get(s.team_name) ?? FALLBACK_COLOUR,
        points,
        gained: points - (s.points_start ?? points),
      }
    })
    .sort((a, b) => a.position - b.position)
}
