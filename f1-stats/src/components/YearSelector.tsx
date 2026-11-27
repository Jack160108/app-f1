import { Link } from 'react-router-dom'
import { YEARS } from '../lib/season'

// Selettore stagione: sono link veri (non bottoni), così ogni anno ha il suo URL
// e funzionano indietro/avanti del browser e il "copia link".
export default function YearSelector({ current }: { current: number }) {
  return (
    <nav aria-label="Stagione" className="flex overflow-hidden rounded-sm border border-linea">
      {YEARS.map((year) => {
        const active = year === current
        return (
          <Link
            key={year}
            to={`/${year}`}
            aria-current={active ? 'page' : undefined}
            className={
              'px-4 py-2 font-display text-xl font-semibold ' +
              (active ? 'bg-f1 text-white' : 'text-cronometro hover:bg-grafite hover:text-cordolo')
            }
          >
            {year}
          </Link>
        )
      })}
    </nav>
  )
}
