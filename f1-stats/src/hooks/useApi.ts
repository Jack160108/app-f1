import { useCallback, useEffect, useState } from 'react'
import type { DependencyList } from 'react'
import { ApiError } from '../services/openf1'

// Stato di una chiamata asincrona. L'unione "discriminata" obbliga a gestire
// tutti e tre i casi: il compilatore sa che `data` esiste solo se status === 'success'.
export type ApiState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ApiError }
  | { status: 'success'; data: T }

/**
 * Esegue `fetcher` quando cambiano le dipendenze `deps` (come l'anno nell'URL)
 * e restituisce lo stato corrente. `reload` rilancia la richiesta (pulsante "Riprova").
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<ApiState<T>>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false // evita di aggiornare lo stato se l'utente ha già cambiato pagina
    setState({ status: 'loading' })

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ status: 'success', data })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const error =
          err instanceof ApiError ? err : new ApiError('http', 'Si è verificato un errore imprevisto.')
        setState({ status: 'error', error })
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  return { state, reload }
}
