import type { ReactNode } from 'react'
import type { ApiError } from '../services/openf1'

// Tre stati che ogni schermata con dati remoti deve saper mostrare:
// caricamento, errore, nessun dato.

export function Loading({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite">
      <p className="mb-4 text-cronometro">
        Carico i dati da OpenF1. Le richieste vengono distanziate per rispettare i limiti del servizio.
      </p>
      <div className="space-y-2" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-16 rounded-sm bg-grafite motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const title =
    error.kind === 'rate-limit'
      ? 'Troppe richieste a OpenF1'
      : error.kind === 'network'
        ? 'Connessione non riuscita'
        : 'OpenF1 non ha risposto correttamente'
  const hint =
    error.kind === 'rate-limit'
      ? 'Il servizio ci ha chiesto di rallentare. Aspetta circa un minuto e riprova.'
      : error.message

  return (
    <div role="alert" className="rounded-sm border border-f1 bg-grafite p-5">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      <p className="mt-1 text-cronometro">{hint}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-sm bg-f1 px-4 py-2 font-semibold text-white hover:bg-red-700"
      >
        Riprova
      </button>
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-sm border border-linea bg-grafite p-5">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {children && <div className="mt-1 text-cronometro">{children}</div>}
    </div>
  )
}
