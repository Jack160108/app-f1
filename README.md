# Pitwall

Web app per consultare i risultati della Formula 1: calendario, risultati di gara,
qualifica e sprint, classifiche piloti e costruttori, pagine pilota/costruttore e
una sezione live.

> Progetto indipendente, non affiliato alla Formula 1. I marchi F1, FORMULA 1,
> GRAND PRIX e simili appartengono a Formula One Licensing B.V.

## Stack

- Next.js (App Router) + TypeScript strict
- Tailwind CSS 4
- Zod per la validazione dei dati
- Vitest + Testing Library per i test
- pnpm come package manager

## Requisiti

- Node.js 20+
- pnpm 12+

## Setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

L'app è disponibile su <http://localhost:3000>.

## Comandi

| Comando | Descrizione |
| --- | --- |
| `pnpm dev` | Avvia il server di sviluppo |
| `pnpm build` | Build di produzione |
| `pnpm start` | Avvia la build di produzione |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Genera i tipi delle route Next e lancia `tsc` |
| `pnpm test` | Test unitari e di componente (Vitest) |
| `pnpm test -- --coverage` | Test con report di copertura |
| `pnpm exec playwright test` | Test end-to-end (Playwright) |
| `pnpm format` | Formatta con Prettier |

## Pagine

- `/` → ultima stagione disponibile
- `/seasons/[season]` → calendario della stagione
- `/seasons/[season]/races/[round]` → risultati gara, qualifica e sprint
- `/seasons/[season]/standings` → classifiche piloti e costruttori (`?round=` opzionale)
- `/seasons/[season]/drivers/[driverId]` → risultati stagionali del pilota
- `/seasons/[season]/constructors/[constructorId]` → risultati stagionali del costruttore
- `/live` → sessione live (o fallback con ultima e prossima gara)

## API interne

Le API esterne sono chiamate solo dal server. Le route interne restituiscono JSON
validato dal dominio:

| Route | Descrizione |
| --- | --- |
| `GET /api/seasons` | Elenco stagioni |
| `GET /api/seasons/[season]/schedule` | Calendario |
| `GET /api/seasons/[season]/races/[round]` | Gara, qualifica e sprint |
| `GET /api/seasons/[season]/races/[round]/timing` | Pit stop |
| `GET /api/seasons/[season]/races/[round]/extras` | Arricchimento OpenF1 |
| `GET /api/seasons/[season]/standings` | Classifiche (`?round=`) |
| `GET /api/live` | Stato sessione live |
| `GET /api/live/stream` | Stream SSE della sessione live |

Gli errori hanno forma `{ "error": { "code": "...", "message": "..." } }` con
status 400/404/502 o 503 `upstream_auth_required`.

## Fonti dati e attribuzioni

- **Jolpica-F1** — storico dal 1950 a oggi. API open source (licenza Apache-2.0),
  compatibile con Ergast: <https://api.jolpi.ca/ergast/f1/>.
  Termini: <https://github.com/jolpica/jolpica-f1/blob/main/TERMS.md>.
- **OpenF1** — arricchimento storico dal 2023. Progetto non ufficiale, non
  associato alla Formula 1. Dati storici gratuiti; il live richiede un
  abbonamento: <https://openf1.org/docs/>.
- **F1 live timing** — feed SignalR pubblico usato per la modalità live anonima.
  Feed non ufficiale, senza garanzie di continuità.

I dati sono mostrati a scopo informativo. Rispettare rate limit e termini delle
fonti; l'app applica rate limiter e cache lato server. Le immagini dei circuiti
derivano da `src/data/f1-circuits.json`.

## Configurazione

Vedi `.env.example`. Nessun segreto è committato: usare `.env.local`.

- `JOLPICA_BASE_URL` — base URL Jolpica.
- `OPENF1_BASE_URL` — base URL OpenF1.
- `OPENF1_USERNAME` / `OPENF1_PASSWORD` — credenziali OAuth2 OpenF1 (opzionali;
  durante il live OpenF1 blocca anche lo storico senza autenticazione).
- `OPENF1_API_KEY` — token Bearer statico di fallback (scade dopo 1 ora).
- `F1_LIVE_REPLAY_FILE` / `F1_LIVE_REPLAY_SESSION_FILE` — replay del live da
  fixture JSON/JSONL.
- `F1_LIVE_REPLAY_INTERVAL_MS` — intervallo del replay.

### Replay del live senza weekend di gara

```bash
F1_LIVE_REPLAY_FILE=tests/fixtures/f1-live/imola-2024-live.jsonl \
F1_LIVE_REPLAY_SESSION_FILE=tests/fixtures/f1-live/imola-2024-subscribe.json \
pnpm dev
```

Aprire `/live` per vedere gli aggiornamenti simulati.

## Architettura

```
src/
  app/           # pagine e route handlers
  domain/        # tipi e schemi Zod indipendenti dalle API
  providers/
    jolpica/     # storico 1950+
    openf1/      # arricchimento 2023+
    f1live/      # live SignalR + replay
  lib/           # http, cache, rate limiter, format, i18n
  components/    # UI riusabile
  data/          # dati statici (circuiti)
tests/
  fixtures/      # risposte API reali
  e2e/           # test Playwright
docs/            # note di design
```

I componenti UI non chiamano mai le API esterne: usano il dominio esposto dai
provider. Cambiare fonte significa aggiungere un provider, non riscrivere l'app.

## Test e CI

- Test unitari/componente: Vitest, senza rete, basati su fixture reali.
- Copertura minima su `src/domain/` e `src/providers/`.
- E2E: Playwright su flusso stagione → gara → classifiche.
- CI: GitHub Actions esegue lint, typecheck, test con copertura e build.

```bash
pnpm lint
pnpm typecheck
pnpm test -- --coverage
pnpm exec playwright test
```

## Deploy

Il progetto è pensato per Vercel (`vercel.json`). Configurare le variabili
d'ambiente in produzione e verificare i limiti di durata delle route SSE/extras.
