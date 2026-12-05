# PITWALL: app risultati Formula 1

> **LEGGI QUESTO FILE PER INTERO PRIMA DI FARE QUALSIASI COSA.**
> È l'unica fonte di verità del progetto: chi lavora qui cambia modello spesso, quindi
> stato, decisioni e log vivono qui e in git.

---

## 0. STATO CORRENTE (aggiornare a fine di OGNI sessione)

| Campo | Valore |
| --- | --- |
| Mini-progetto corrente | **Nessuno** — MP9 e MP10 completati |
| Ultimo completato | MP10 Qualità/CI + MP9 Rifinitura Fase 1 (Lighthouse a11y 100 su 5 pagine) |
| Prossima azione concreta | Committare le modifiche pendenti e verificare il deploy Vercel; poi decidere il prossimo MP (es. i18n multilingua o live reale) |
| Blocchi / domande aperte | Modifiche non committate; OpenF1 blocca anche lo storico durante le sessioni live e l'accesso autenticato è a pagamento; nessuna sessione live reale (live testato via replay); i18n predisposta ma solo `it` |
| Ultimo commit | `b6f438f` MP9/MP10: entity pages, i18n, accessibility, CI and E2E |

---

## 1. PROTOCOLLO DI LAVORO (obbligatorio)

### Inizio sessione

1. Leggi tutto questo file, in particolare sezioni 0, 5 e 6.
2. Esegui `git status` e `git log --oneline -15`: se non combaciano con lo stato dichiarato, **fermati, segnala la discrepanza e correggi prima il file**.
3. Esegui install, lint, typecheck e test per verificare che il progetto parta verde.
4. Lavora **solo sul mini-progetto corrente** (sezione 0).

### Durante la sessione

- Un MP alla volta, niente anticipi.
- Spunta i task `[x]` man mano.
- Ogni decisione tecnica non ovvia va in sezione 5 con una riga di motivazione.
- Prima di usare un'API esterna leggi la doc ufficiale aggiornata (endpoint, limiti, auth); se non hai web, dichiara l'assunzione nel Decision log.
- Non inventare campi di risposta: salva una risposta reale in `tests/fixtures/` e basa i tipi su quella.
- Mai segreti nel repo: credenziali in `.env.local` (già ignorato) e documentate in `.env.example`.

### Fine di un MP / fine sessione

- Un MP è fatto solo se **tutta la DoD** è vera; allora `pnpm lint && pnpm typecheck && pnpm test`, commit `MPx: ...`, tag `mpx-done`, aggiorna sezione 0/4/6.
- A fine sessione aggiorna **sempre** sezione 0 e aggiungi una riga al log (sezione 6) con fatto, resta, problemi.
- Anche il lavoro parziale va committato (`WIP MPx: ...`).

### Regole di stile

- TypeScript `strict`, niente `any` (usa `unknown` + Zod ai confini).
- Codice, commenti, nomi e commit in **inglese**; testi UI in **italiano** (pronti per i18n).
- File piccoli e funzioni pure; i componenti UI non chiamano mai API esterne: passano dai provider.
- Nessuna dipendenza nuova senza motivazione nel Decision log.

---

## 2. OBIETTIVO E SCOPE

App web con i risultati di Formula 1.

- **Fase 1 (storico):** calendario, risultati gara/qualifica/sprint e classifiche piloti/costruttori, da API pubbliche.
- **Fase 2 (live):** durante i weekend, posizioni, giri e messaggi direzione gara quasi in tempo reale.

**Fuori scope:** account utente, pagamenti, notifiche push, telemetria avanzata, app mobile nativa.

---

## 3. STACK E ARCHITETTURA

### Stack

Next.js (App Router) + TypeScript strict · Tailwind CSS · Zod · TanStack Query · Vitest + Testing Library · pnpm. Versioni bloccate dal lockfile.

### Fonti dati

| Fonte | Uso | Copertura | Note |
| --- | --- | --- | --- |
| **Jolpica-F1** (successore Ergast) | Storico: calendari, risultati, qualifiche, sprint, classifiche, piloti, circuiti, pit stop, giri | 1950 → oggi | `https://api.jolpi.ca/ergast/f1/`; endpoint con `/` o `.json`; `limit` max 100 + `offset`; rate limit indicativo burst 4/s, ~500/h. Verifica `docs/rate_limits.md` del repo `jolpica/jolpica-f1`. |
| **OpenF1** | Arricchimento storico (2023+) | 2023 → oggi | `https://api.openf1.org/v1/`; storico gratuito, limiti ~3/s e 30/min; durante il live tutto richiede auth a pagamento. Verifica openf1.org/docs. |
| **F1 Live timing** (SignalR) | Live anonimo: posizioni, giri, messaggi, bandiere, meteo | Sessione in corso | Feed pubblico SignalR via SSE; niente credenziali; replay via fixture. |

Endpoint Jolpica principali: `/{season}/`, `/{season}/{round}/results|qualifying|sprint/`, `/{season}/driverstandings|constructorstandings/`, `/current/last/results/`.

### Provider astratti

L'UI conosce solo il dominio e le interfacce in `src/providers/types.ts` (`HistoricalProvider`, `LiveProvider`). Cambiare fonte = aggiungere un provider, non riscrivere l'app.

### Struttura cartelle

```
src/
  app/           # pagine + route handlers (/api/*)
  domain/        # tipi + schemi Zod (nessuna dipendenza da API)
  providers/
    types.ts
    jolpica/     # client, mapper, provider (storico 1950+)
    openf1/      # client, mapper, provider (arricchimento 2023+)
    f1live/      # client SignalR, mapper, provider (live + replay)
  lib/           # http, rate limiter, cache, format, circuit-map, compounds
  components/    # UI riusabile
  data/          # f1-circuits.json
tests/fixtures/  # risposte API reali salvate
docs/            # note di design
```

### Regole sui dati

- Rispetta i rate limit con limiter lato server; le API esterne si chiamano **solo dal server**.
- Stagioni concluse immutabili → cache lunga; stagione in corso → cache breve.
- I test non chiamano mai le API vere: usano le fixture.

---

## 4. MINI-PROGETTI

Legenda: `[ ]` da fare, `[~]` in corso, `[x]` completato. Ogni MP ha una DoD verificabile.

### Fase 1 — dati storici

- **MP0 Setup `[x]`** — Next.js + TS strict + Tailwind, ESLint/Prettier/Vitest, script e struttura cartelle. DoD: lint/typecheck/test/build verdi.
- **MP1 Dominio `[x]`** — tipi e schemi Zod (`Season`, `Race`, `Circuit`, `Driver`, `Constructor`, risultati, classifiche), casi limite (ritiri, tempi mancanti, sprint assente, stagioni vecchie). DoD: export da `src/domain/index.ts`, zero `any`.
- **MP2 Client HTTP Jolpica `[x]`** — fetch con timeout/retry/backoff, rate limiter, paginazione, schemi raw, fixture reali, test senza rete.
- **MP3 Cache `[x]`** — `Cache` async (memoria + file `.cache/`), TTL per stagione, integrata nel client; test hit/miss/scadenza.
- **MP4 JolpicaProvider `[x]`** — mapper verso il dominio, provider + factory singleton, gestione ritiri/squalifiche/dati assenti. DoD: nessun tipo Jolpica fuori dal provider.
- **MP5 API interne `[x]`** — `/api/seasons`, `/schedule`, `/races/[round]`, `/standings`; validazione, errori JSON coerenti, cache header, test con provider finto.
- **MP6 UI calendario `[x]`** — layout responsive, tema chiaro/scuro, selettore stagione, calendario con stati loading/errore/vuoto.
- **MP7 Pagina gara `[x]`** — tab Gara/Qualifica/Sprint, tabelle scrollabili, giro veloce, ritiri. DoD: gare dal 1950 a oggi.
- **MP8 Classifiche `[x]`** — tab Piloti/Costruttori, gestioni pre-1958, classifica opzionale per round.
- **MP9 Rifinitura Fase 1 `[x]`** — dettaglio pilota/costruttore, i18n, accessibilità, 404/error boundary, README completo, verifica termini API. DoD: Lighthouse a11y ≥ 90, README completo.
- **MP10 Qualità e CI `[x]`** — workflow CI, soglia copertura su `domain/` + `providers/`, E2E Playwright minimo. DoD: CI verde, E2E locale.

### Fase 2 — arricchimento e live

- **MP11 OpenF1 storico `[x]`** — client con rate limiter stretto, mapper sessions/meetings/drivers/laps/stints/pit/weather, arricchimento gara 2023+, degrado senza errori.
- **MP12 Architettura live `[x]`** — doc `docs/live-architecture.md`: auth, limiti, trasporto SSE, `LiveSnapshot`, credenziali server-only.
- **MP13 LiveProvider `[x]`** — live anonimo F1 SignalR (SSE), route `/api/live` e `/api/live/stream`, replay/mock con fixture, test. DoD: nessuna credenziale nei bundle.
- **MP14 UI live `[x]`** — pagina `/live` (stato sessione, posizioni, messaggi/bandiere, riconnessione, fallback), extras OpenF1 lazy (strategia, pit, meteo, race control, radio, sorpassi, ritiri).
- **MP15 Deploy `[x]`** — Vercel (`vercel.json`, `maxDuration` per stream ed extras), env di produzione, app online. DoD: storico funzionante, live via env.

---

## 5. DECISION LOG (sintesi)

Formato: `YYYY-MM-DD | MP | Decisione | Motivo`

| Data | MP | Decisione | Motivo |
| --- | --- | --- | --- |
| (inizio) | - | Jolpica per lo storico, OpenF1 per il live; provider astratti dietro interfacce | Ergast dismesso; cambiare fonte senza toccare l'UI |
| 2026-12-01 | MP0 | Next.js 16.4.6 App Router, TS strict, Tailwind 4, Vitest 5, Prettier; rimosso scaffold Vite | Allineamento allo stack di progetto |
| 2026-12-01 | MP1 | Zod 4.6.7, campi assenti come `null` espliciti | Validazione ai confini, zero `any` |
| 2026-12-01 | MP2 | Token bucket (burst 4, 500/h), HTTP timeout + retry solo 429/5xx con backoff, schemi raw, fixture reali, User-Agent custom | Rispetto rate limit e test offline |
| 2026-12-01 | MP3 | Cache async memoria + file (`.cache/`, chiavi hash SHA-256), TTL 30g concluse / 10m corrente / 24h stagioni | Immutabilità e risparmio rate limit |
| 2026-12-01 | MP4 | Mapper puri + provider singleton con file cache; normalizzazioni (stringhe vuote → null, status `Unknown`) | Output dominio solido, nessun tipo Jolpica fuori |
| 2026-12-01 | MP5 | Risposte a oggetto, errori `{ error: { code, message } }` (400/404/502), `Cache-Control`, route factory iniettabili | Contratti espliciti e testabilità |
| 2026-12-01 | MP6 | URL `/seasons/[season]`, `/` → ultima stagione, SSR diretto dal provider, tema class-based, date `it-IT`/UTC | Navigazione prevedibile, niente round-trip interni |
| 2026-12-01 | MP7 | Tab Gara/Qualifica/Sprint, tabelle scrollabili, giro veloce da `rank` o confronto tempi, stati tradotti | UX mobile e dati storici incompleti |
| 2026-12-02 | MP13/14 | Live gratuito su F1 SignalR anonimo via SSE (`/signalrcore?id=`), non OpenF1 paid; replay via `F1_LIVE_REPLAY_*` | Gratis e testabile senza weekend di gara |
| 2026-12-02 | MP14 | Extras OpenF1 lazy con cache, schemi reali snake_case, fixture 2024 Imola | Rate limit stretto: caricamento on-demand |
| 2026-12-03 | MP14 | Jolpica esteso (programma, coordinate, link, numeri, pit stop); `/timing` solo pit stop; classifiche `?round=`; F1 `TopThree`/griglia/stopped | Colmare i dati disponibili senza sprecare richieste |
| 2026-12-03 | UI P1 | `SeasonNav`, tabelle classifiche con card/badge, `SeasonSelector target="standings"` | Navigazione tra calendario e classifiche |
| 2026-12-04 | UI P0–P4 | Token semantici CSS, font Inter/Barlow, shell `max-w-6xl`, header/nav, gara con hero+anchor, live ridisegnato, `StatePanel` | Restyling coerente chiaro/scuro e accessibile |
| 2026-12-04 | MP14 | OpenF1 OAuth2 (username/password → Bearer con refresh, `OPENF1_API_KEY` fallback); 401 → 503 `upstream_auth_required` con "Riprova" | Durante il live OpenF1 blocca anche lo storico; nessun account gratuito |
| 2026-12-05 | verifica | Riparati errori typecheck (import JSON come valore, arità `onTopic`, tipi `RawSectors`, predicate del test) | Riportare lint/typecheck/test/build verdi |
| 2026-12-05 | MP9 | Dettaglio pilota/costruttore via Jolpica `/{season}/drivers|constructors/{id}/results/` (verificato: altra forma = 0 risultati); `parseEntityId`, `SeasonSelector` target entità, link da classifiche | Pagine navigabili dai dati esistenti senza nuove fonti |
| 2026-12-05 | MP9 | i18n minimale `src/lib/i18n.ts` (`it` di default, messaggi centralizzati); skip link, `main#main-content`, tabelle con caption/scope; token `--subtle` scurito per contrasto | Predisporre traduzioni e raggiungere Lighthouse a11y 100 |
| 2026-12-05 | MP10 | E2E Playwright con provider fixture (`PITWALL_E2E_FIXTURES=1`), CI in due job (qualità + e2e), coverage Vitest 80/70/80/80 su `domain`+`providers` | Test deterministici senza rete; pipeline completa |
| 2026-12-05 | MP10 | Esclusi dal coverage unit `f1live/client.ts` e `f1live/provider.ts` (streaming/SSE, coperti da mapper ed E2E); `e2e-fixture.ts` escluso perché solo test | Evitare soglie artificiali su codice di integrazione non unit-testabile |

---

## 6. LOG DELLE SESSIONI (sintesi)

| Data | Modello | MP | Fatto | Prossima azione / problemi |
| --- | --- | --- | --- | --- |
| (inizio) | pianificazione | - | Creato il piano | Iniziare MP0 |
| 2026-12-01 | deepseek-v4.1-flash-free | MP0–MP4 | Setup Next.js 16, dominio Zod, HTTP+rate limiter, cache, provider Jolpica; 104 test | MP5 |
| 2026-12-01 | deepseek-v4.1-flash-free | MP5–MP8 | API interne, calendario, pagina gara, classifiche; 189 test; smoke su stagioni storiche | MP9 |
| 2026-12-01 | deepseek-v4.1-flash-free | MP9–MP12 | A11y/i18n, CI+copertura+E2E setup, OpenF1 storico, design live | MP13 |
| 2026-12-01 | deepseek-v4.1-flash-free | MP13–MP15 | LiveProvider SSE, UI `/live`, deploy Vercel | Verificare deploy |
| 2026-12-02 | deepseek-v4.1-flash-free | MP14/15 | Fix 404 dev, extras OpenF1, riscrittura live su F1 SignalR + replay | Testare via replay (no live reale) |
| 2026-12-03 | deepseek-v4.1-flash-free | MP14 | Arricchimento Jolpica/OpenF1/F1, route timing, classifiche per round; 185 test | Commit + deploy |
| 2026-12-04 | deepseek-v4.1-flash-free | UI/MP14 | Restyling P0–P4, QA responsive CDP, OAuth2 OpenF1; 193 test verdi | Commit + deploy |
| 2026-12-05 | deepseek-v4.1-flash-free | verifica | Fix errori typecheck; lint pulito, typecheck ok, 193 test, build verde | Committare e verificare deploy; modifiche ancora non committate |
| 2026-12-05 | deepseek-v4.1-flash-free | MP9–MP10 | Pagine entità, i18n, a11y (Lighthouse 100 su 5 pagine), README, CI GitHub Actions, coverage 80/70/80/80, E2E Playwright con fixture; 200 test verdi | Committare e verificare deploy; decidere prossimo MP |

---

## 7. PROMPT DI AVVIO SESSIONE

Incolla a inizio sessione:

```
Leggi AGENTS.md per intero e segui il protocollo della sezione 1.
Verifica che lo stato dichiarato corrisponda a git, poi continua dal mini-progetto
indicato nella sezione 0. Lavora solo su quell'MP. A fine sessione aggiorna
la sezione 0 e il log, e fai commit.
```

Per chiudere in sicurezza prima di cambiare modello:

```
Stiamo per cambiare modello. Aggiorna AGENTS.md (sezione 0 e log) con lo stato esatto,
spunta i task fatti, scrivi la prossima azione concreta e fai commit WIP.
```
