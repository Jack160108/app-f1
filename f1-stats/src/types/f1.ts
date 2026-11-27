// Modelli TypeScript: descrivono la forma dei JSON restituiti da OpenF1.
// Sono come le classi "solo dati" di Java: servono al compilatore per avvisarci
// se sbagliamo il nome di un campo. Ho incluso solo i campi che usiamo.
// I campi "number | null" possono arrivare vuoti dall'API.

/** Un weekend di gara (endpoint /meetings). */
export interface Meeting {
  meeting_key: number
  meeting_name: string // es. "Australian Grand Prix"
  meeting_official_name: string
  location: string
  country_name: string
  country_code: string
  country_flag?: string // URL dell'immagine della bandiera
  circuit_short_name: string
  date_start: string // ISO 8601
  date_end: string
  year: number
}

/** Una sessione del weekend: prove, qualifiche, sprint, gara (endpoint /sessions). */
export interface Session {
  session_key: number
  session_name: string // "Race", "Qualifying", ...
  meeting_key: number
  date_start: string
  date_end: string
}

/** Posizione di un pilota nel campionato dopo la gara (endpoint /championship_drivers). */
export interface DriverStanding {
  driver_number: number
  session_key: number
  meeting_key: number
  position_start: number | null // posizione prima della gara
  position_current: number | null // posizione dopo la gara
  points_start: number | null
  points_current: number | null
}

/** Posizione di una scuderia nel campionato dopo la gara (endpoint /championship_teams). */
export interface TeamStanding {
  team_name: string
  session_key: number
  meeting_key: number
  position_start: number | null
  position_current: number | null
  points_start: number | null
  points_current: number | null
}

/** Anagrafica di un pilota in una sessione (endpoint /drivers). */
export interface Driver {
  driver_number: number
  full_name: string
  name_acronym: string // es. "VER"
  team_name: string
  team_colour: string // esadecimale SENZA "#", es. "3671C6"
}
