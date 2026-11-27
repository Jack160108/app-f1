import { Navigate, useParams } from 'react-router-dom'
import MeetingCard from '../components/MeetingCard'
import type { MeetingStatus } from '../components/MeetingCard'
import PageShell from '../components/PageShell'
import { EmptyState, ErrorBox, Loading } from '../components/states'
import { useApi } from '../hooks/useApi'
import { isGrandPrix, isPast } from '../lib/format'
import { parseYear } from '../lib/season'
import { getMeetings } from '../services/openf1'

// Pagina "contenitore": valida l'anno nell'URL e poi mostra il contenuto vero.
// (Si separa in due componenti perché gli hook non possono stare dopo un `return` condizionale.)
export default function CalendarPage() {
  const { year: yearParam } = useParams()
  const year = parseYear(yearParam)
  if (year === null) return <Navigate to="/" replace />
  return <CalendarContent year={year} />
}

function CalendarContent({ year }: { year: number }) {
  // Una sola richiesta: /meetings?year=...  (nuova richiesta solo se cambia l'anno)
  const { state, reload } = useApi(() => getMeetings(year), [year])

  return (
    <PageShell year={year}>
      <h1 className="font-display text-5xl font-bold">Stagione {year}</h1>

      <div className="mt-6">
        {state.status === 'loading' && <Loading rows={8} />}
        {state.status === 'error' && <ErrorBox error={state.error} onRetry={reload} />}
        {state.status === 'success' && <CalendarList meetings={state.data} />}
      </div>
    </PageShell>
  )
}

function CalendarList({ meetings: all }: { meetings: Awaited<ReturnType<typeof getMeetings>> }) {
  // Togliamo i test pre-stagione e ordiniamo per data: la posizione in lista è il numero del round.
  const meetings = all
    .filter(isGrandPrix)
    .sort((a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime())

  if (meetings.length === 0) {
    return (
      <EmptyState title="Calendario non disponibile">
        OpenF1 non ha ancora pubblicato i Gran Premi di questa stagione.
      </EmptyState>
    )
  }

  const now = new Date()
  const nextIndex = meetings.findIndex((m) => !isPast(m, now)) // primo GP non ancora concluso
  const done = nextIndex === -1 ? meetings.length : nextIndex

  return (
    <>
      <p className="mb-5 text-cronometro">
        {meetings.length} Gran Premi in calendario, {done} già disputati.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {meetings.map((meeting, index) => {
          const status: MeetingStatus =
            index < done ? 'done' : index === nextIndex ? 'next' : 'upcoming'
          return (
            <li key={meeting.meeting_key}>
              <MeetingCard meeting={meeting} round={index + 1} status={status} />
            </li>
          )
        })}
      </ul>
    </>
  )
}
