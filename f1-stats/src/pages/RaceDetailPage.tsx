import { Link, Navigate, useParams } from 'react-router-dom'
import PageShell from '../components/PageShell'
import { DriversTable, TeamsTable } from '../components/StandingsTables'
import { EmptyState, ErrorBox, Loading } from '../components/states'
import { useApi } from '../hooks/useApi'
import { formatDateRange, isPast } from '../lib/format'
import { parseYear } from '../lib/season'
import { buildDriverRows, buildTeamRows } from '../lib/standings'
import { getMeetings, getRaceDetail } from '../services/openf1'
import type { RaceDetail } from '../services/openf1'
import type { Meeting } from '../types/f1'

export default function RaceDetailPage() {
  const { year: yearParam, meetingKey: keyParam } = useParams()
  const year = parseYear(yearParam)
  const meetingKey = Number(keyParam)
  if (year === null || !Number.isInteger(meetingKey)) return <Navigate to="/" replace />
  return <RaceDetailContent year={year} meetingKey={meetingKey} />
}

// Risultato del caricamento: il weekend (se esiste) e le classifiche (se disponibili).
interface PageData {
  meeting: Meeting | null
  detail: RaceDetail | null
}

async function loadPage(year: number, meetingKey: number): Promise<PageData> {
  // 1) Il calendario è quasi sempre già in cache (lo abbiamo aperto per cliccare il GP).
  const meetings = await getMeetings(year)
  const meeting = meetings.find((m) => m.meeting_key === meetingKey) ?? null
  if (!meeting) return { meeting: null, detail: null }

  // 2) GP futuro: inutile chiamare l'API, risparmiamo richieste.
  if (!isPast(meeting)) return { meeting, detail: null }

  // 3) GP concluso: sessione Race + classifiche piloti/costruttori + anagrafica.
  return { meeting, detail: await getRaceDetail(meetingKey) }
}

function RaceDetailContent({ year, meetingKey }: { year: number; meetingKey: number }) {
  const { state, reload } = useApi(() => loadPage(year, meetingKey), [year, meetingKey])

  return (
    <PageShell year={year}>
      <Link to={`/${year}`} className="inline-flex items-center gap-1 text-cronometro hover:text-cordolo">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="2" />
        </svg>
        Calendario {year}
      </Link>

      <div className="mt-4">
        {state.status === 'loading' && <Loading rows={8} />}
        {state.status === 'error' && <ErrorBox error={state.error} onRetry={reload} />}
        {state.status === 'success' && <RaceContent data={state.data} year={year} />}
      </div>
    </PageShell>
  )
}

function RaceContent({ data, year }: { data: PageData; year: number }) {
  const { meeting, detail } = data

  if (!meeting) {
    return (
      <EmptyState title="Gran Premio non trovato">
        Questo Gran Premio non fa parte del calendario {year}.
      </EmptyState>
    )
  }

  return (
    <>
      <h1 className="font-display text-5xl font-bold">{meeting.meeting_name}</h1>
      <p className="mt-1 text-lg text-cronometro">
        {meeting.circuit_short_name}, {meeting.country_name}
      </p>
      <p className="text-cronometro">{formatDateRange(meeting.date_start, meeting.date_end)}</p>

      <div className="mt-8">
        {!isPast(meeting) ? (
          <EmptyState title="Gara non ancora disputata">
            Le classifiche saranno disponibili dopo il Gran Premio, previsto per il periodo{' '}
            {formatDateRange(meeting.date_start, meeting.date_end)}.
          </EmptyState>
        ) : !detail || (detail.driverStandings.length === 0 && detail.teamStandings.length === 0) ? (
          <EmptyState title="Classifiche non ancora disponibili">
            OpenF1 non ha ancora pubblicato i dati di questa gara. Riprova tra qualche ora.
          </EmptyState>
        ) : (
          <Standings detail={detail} />
        )}
      </div>
    </>
  )
}

function Standings({ detail }: { detail: RaceDetail }) {
  const driverRows = buildDriverRows(detail.driverStandings, detail.drivers)
  const teamRows = buildTeamRows(detail.teamStandings, detail.drivers)

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="mb-1 font-display text-3xl font-bold">Classifica piloti</h2>
        <p className="mb-3 text-sm text-cronometro">
          Punti totali dopo questo Gran Premio. La colonna Gara mostra i punti guadagnati.
        </p>
        {driverRows.length > 0 ? (
          <DriversTable rows={driverRows} />
        ) : (
          <EmptyState title="Classifica piloti non disponibile" />
        )}
      </section>

      <section>
        <h2 className="mb-1 font-display text-3xl font-bold">Classifica costruttori</h2>
        <p className="mb-3 text-sm text-cronometro">
          Punti totali dopo questo Gran Premio. La colonna Gara mostra i punti guadagnati.
        </p>
        {teamRows.length > 0 ? (
          <TeamsTable rows={teamRows} />
        ) : (
          <EmptyState title="Classifica costruttori non disponibile" />
        )}
      </section>
    </div>
  )
}
