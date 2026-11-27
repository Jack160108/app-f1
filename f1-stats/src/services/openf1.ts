// Servizio per l'API OpenF1. È l'UNICO file che fa chiamate di rete: le pagine
// chiamano solo le funzioni esportate in fondo (getMeetings, getRaceDetail...).
//
// Fa tre cose per rispettare il piano gratuito (3 richieste/s, 30 richieste/min):
//   1. CACHE: memoria + localStorage con scadenza (TTL). Una richiesta già fatta non si ripete.
//   2. CODA: le richieste partono una alla volta, distanziate, e mai più di 28 al minuto.
//   3. ERRORI: un 429 viene ritentato con attesa; se fallisce ancora si lancia un ApiError
//      con un tipo preciso, così l'interfaccia può mostrare un messaggio chiaro.

import type { Driver, DriverStanding, Meeting, Session, TeamStanding } from '../types/f1'

const BASE_URL = 'https://api.openf1.org/v1/'
const CACHE_PREFIX = 'f1stats:'

const MINUTE = 60_000
const TTL = {
  SHORT: 10 * MINUTE, // risposte vuote: la gara potrebbe essere pubblicata a breve
  MEETINGS: 6 * 60 * MINUTE, // il calendario cambia raramente
  FINAL: 7 * 24 * 60 * MINUTE, // dati di gare già disputate: non cambiano più
}

// ---------------------------------------------------------------- Errori

export type ApiErrorKind = 'rate-limit' | 'network' | 'http'

export class ApiError extends Error {
  kind: ApiErrorKind
  status?: number

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

// ---------------------------------------------------------------- Coda con rate limit

const MIN_GAP_MS = 400 // limite: 3 al secondo (333 ms) + margine
const MAX_PER_MINUTE = 28 // limite: 30 al minuto, teniamo 2 di margine

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const sentAt: number[] = [] // orari (ms) delle richieste partite nell'ultimo minuto
let queueTail: Promise<unknown> = Promise.resolve() // fine della coda

/** Aspetta finché è lecito inviare una richiesta, poi registra l'orario. */
async function waitForSlot(): Promise<void> {
  for (;;) {
    const now = Date.now()
    while (sentAt.length > 0 && now - sentAt[0] >= MINUTE) sentAt.shift()

    const last = sentAt[sentAt.length - 1] ?? 0
    const waitGap = Math.max(0, last + MIN_GAP_MS - now)
    const waitWindow = sentAt.length >= MAX_PER_MINUTE ? sentAt[0] + MINUTE - now : 0
    const wait = Math.max(waitGap, waitWindow)

    if (wait <= 0) break
    await sleep(wait)
  }
  sentAt.push(Date.now())
}

/** Mette il task in fila: parte solo quando i precedenti sono partiti e c'è "posto". */
function schedule<T>(task: () => Promise<T>): Promise<T> {
  const run = queueTail.then(async () => {
    await waitForSlot()
    return task()
  })
  queueTail = run.catch(() => undefined) // un errore non deve bloccare la coda
  return run
}

// ---------------------------------------------------------------- Cache

interface CacheEntry<T> {
  expires: number // timestamp (ms) di scadenza
  data: T
}

const memory = new Map<string, CacheEntry<unknown>>()
const inFlight = new Map<string, Promise<unknown>>() // richieste in corso, per non duplicarle

function readCache<T>(key: string): T | null {
  const now = Date.now()

  const inMemory = memory.get(key)
  if (inMemory && inMemory.expires > now) return inMemory.data as T

  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (raw) {
      const entry = JSON.parse(raw) as CacheEntry<T>
      if (entry.expires > now) {
        memory.set(key, entry) // la riportiamo in memoria per le letture successive
        return entry.data
      }
      localStorage.removeItem(CACHE_PREFIX + key) // scaduta
    }
  } catch {
    // localStorage bloccato o JSON corrotto: ignoriamo, si rifà la richiesta
  }
  return null
}

function writeCache<T>(key: string, data: T, ttl: number): void {
  const entry: CacheEntry<T> = { expires: Date.now() + ttl, data }
  memory.set(key, entry)
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry))
  } catch {
    // spazio esaurito: la cache in memoria funziona comunque
  }
}

// ---------------------------------------------------------------- Richieste

const MAX_RETRIES = 2
const RETRY_DELAY_MS = 5_000

async function fetchWithRetry<T>(url: string): Promise<T[]> {
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await schedule(() => fetch(url)) // ogni tentativo passa dalla coda
    } catch {
      throw new ApiError('network', 'Impossibile contattare OpenF1. Controlla la connessione.')
    }

    if (res.status === 429) {
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY_MS * (attempt + 1)) // 5 s, poi 10 s
        continue
      }
      throw new ApiError('rate-limit', 'OpenF1 ha ricevuto troppe richieste.', 429)
    }

    // OpenF1 risponde 404 quando la ricerca non trova nulla: per noi è una lista vuota.
    if (res.status === 404) return []

    if (!res.ok) {
      throw new ApiError('http', `OpenF1 ha risposto con errore ${res.status}.`, res.status)
    }

    try {
      return (await res.json()) as T[]
    } catch {
      throw new ApiError('http', 'La risposta di OpenF1 non è leggibile.', res.status)
    }
  }
}

/** Funzione base: cache -> richiesta in corso -> rete (con coda). Ritorna sempre un array. */
async function get<T>(
  endpoint: string,
  params: Record<string, string | number>,
  ttl: number,
): Promise<T[]> {
  const url = new URL(endpoint, BASE_URL)
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value))
  }
  const key = url.toString()

  const cached = readCache<T[]>(key)
  if (cached !== null) return cached

  const pending = inFlight.get(key) as Promise<T[]> | undefined
  if (pending) return pending

  const promise = fetchWithRetry<T>(key)
    .then((data) => {
      // Una risposta vuota si salva per poco: i dati potrebbero arrivare più tardi.
      writeCache(key, data, data.length === 0 ? Math.min(ttl, TTL.SHORT) : ttl)
      return data
    })
    .finally(() => inFlight.delete(key))

  inFlight.set(key, promise)
  return promise
}

// ---------------------------------------------------------------- API pubblica

/** Tutti i weekend di una stagione (inclusi i test pre-stagione). */
export function getMeetings(year: number): Promise<Meeting[]> {
  return get<Meeting>('meetings', { year }, TTL.MEETINGS)
}

/** La sessione "Race" di un weekend, oppure null se non esiste ancora. */
export async function getRaceSession(meetingKey: number): Promise<Session | null> {
  const sessions = await get<Session>(
    'sessions',
    { meeting_key: meetingKey, session_name: 'Race' },
    TTL.FINAL,
  )
  return sessions[0] ?? null
}

export function getDriverStandings(sessionKey: number): Promise<DriverStanding[]> {
  return get<DriverStanding>('championship_drivers', { session_key: sessionKey }, TTL.FINAL)
}

export function getTeamStandings(sessionKey: number): Promise<TeamStanding[]> {
  return get<TeamStanding>('championship_teams', { session_key: sessionKey }, TTL.FINAL)
}

export function getDrivers(sessionKey: number): Promise<Driver[]> {
  return get<Driver>('drivers', { session_key: sessionKey }, TTL.FINAL)
}

export interface RaceDetail {
  session: Session
  driverStandings: DriverStanding[]
  teamStandings: TeamStanding[]
  drivers: Driver[]
}

/**
 * Tutto ciò che serve alla pagina di dettaglio: trova la gara, poi scarica classifiche
 * e anagrafica. Le tre richieste finali partono insieme, ma la coda le distanzia da sola.
 * Ritorna null se per questo weekend non esiste una sessione "Race".
 */
export async function getRaceDetail(meetingKey: number): Promise<RaceDetail | null> {
  const session = await getRaceSession(meetingKey)
  if (!session) return null

  const [driverStandings, teamStandings, drivers] = await Promise.all([
    getDriverStandings(session.session_key),
    getTeamStandings(session.session_key),
    getDrivers(session.session_key),
  ])
  return { session, driverStandings, teamStandings, drivers }
}
