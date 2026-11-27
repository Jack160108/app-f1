import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import YearSelector from './YearSelector'

// Cornice comune a tutte le pagine: intestazione con logo e selettore anno + contenuto.
export default function PageShell({ year, children }: { year: number; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-linea py-5">
        <Link to="/" className="flex items-center gap-3">
          <span className="h-7 w-1.5 bg-f1" aria-hidden="true" />
          <span className="font-display text-3xl font-bold tracking-tight">F1 Stats</span>
        </Link>
        <YearSelector current={year} />
      </header>
      <main className="pt-8">{children}</main>
    </div>
  )
}
