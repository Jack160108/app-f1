import { Link } from 'react-router-dom'
import { formatDateRange } from '../lib/format'
import type { Meeting } from '../types/f1'

export type MeetingStatus = 'done' | 'next' | 'upcoming'

interface Props {
  meeting: Meeting
  round: number // numero del GP nella stagione (1, 2, 3...)
  status: MeetingStatus
}

// Scheda di un Gran Premio. Il numero del round è l'elemento grafico principale:
// bianco se già disputato, rosso per il prossimo, grigio per i successivi.
export default function MeetingCard({ meeting, round, status }: Props) {
  const roundColour =
    status === 'next' ? 'text-f1' : status === 'done' ? 'text-cordolo' : 'text-cronometro'

  return (
    <Link
      to={`/${meeting.year}/gp/${meeting.meeting_key}`}
      className="flex items-center gap-4 rounded-sm border border-linea bg-grafite p-4 hover:border-f1"
    >
      <span
        className={`w-14 shrink-0 text-right font-display text-5xl font-bold leading-none ${roundColour}`}
        aria-label={`Round ${round}`}
      >
        {round}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate font-display text-2xl font-semibold leading-tight">
          {meeting.meeting_name}
        </span>
        <span className="block truncate text-cronometro">
          {meeting.circuit_short_name}, {meeting.country_name}
        </span>
        <span className="mt-1 block text-sm text-cronometro">
          {formatDateRange(meeting.date_start, meeting.date_end)}
          {status === 'next' && <span className="ml-2 font-semibold text-f1">Prossimo GP</span>}
        </span>
      </span>

      {meeting.country_flag && (
        <img
          src={meeting.country_flag}
          alt=""
          loading="lazy"
          className="h-6 w-9 shrink-0 rounded-[2px] object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none' // se l'immagine non carica, la nascondiamo
          }}
        />
      )}
    </Link>
  )
}
