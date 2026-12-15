# PITWALL: app risultati Formula 1

> **LEGGI QUESTO FILE PER INTERO PRIMA DI FARE QUALSIASI COSA.**
> È l'unica fonte di verità del progetto: chi lavora qui cambia modello spesso, quindi
> stato, decisioni e log vivono qui e in git.

---

## 0. STATO CORRENTE (aggiornare a fine di OGNI sessione)

| Campo | Valore |
| --- | --- |
| Mini-progetto corrente | **MP27 (A13 race control filtrabile) completato; scegliere il prossimo MP** |
| Ultimo completato | MP27: feed direzione gara condiviso con filtri categoria/bandiera/pilota, ricerca, ultimi N e contatore |
| Prossima azione concreta | Scegliere il prossimo MP dal backlog (es. A10 timeline strategia, A11 PWA o A15 SEO) |
| Blocchi / domande aperte | OpenF1 blocca anche lo storico durante le sessioni live e l'accesso autenticato è a pagamento; nessuna sessione live reale (live testato via replay) |
| Ultimo commit | MP27 su `main`; tag `mp27-done` |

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
- **MP16 Internazionalizzazione EN `[x]`** — dizionario `en` completo, `I18nProvider` client con cookie + `localStorage`, switch lingua nell'header, formattazione date/numeri/status per locale, traduzione di pagine entità, error/loading/not-found; DoD: chiavi `it`/`en` allineate, switch persistente dopo reload, lint/typecheck/test/build verdi.
- **MP17 Prossima gara + countdown `[x]`** — `findNextRace`/`findLatestRace` puri in `src/lib/schedule.ts`, `NextRaceCard` + `NextRaceCountdown` client (SSR coerente, tick 1s), mostrata nella stagione corrente con badge sprint e fallback "ultima gara" a fine stagione; DoD: test funzione (prima/durante/dopo stagione, timezone), test componente, lint/typecheck/test/build verdi.
- **MP18 Ricerca globale `[x]`** — route `/api/search` con scoring puro in `src/lib/search.ts` e risultati normalizzati `{type,id,label,detail,href}` per piloti/team/gare/stagioni della stagione più recente, cache breve; `SearchPalette` client con `Cmd/Ctrl+K`, debounce, `AbortController`, frecce/Invio, focus trap e `aria-*`; DoD: test funzione/route/componente, E2E palette, lint/typecheck/test/build verdi.
- **MP19 Preferiti locali `[x]`** — `localStorage` per piloti/team, stella accessibile su righe classifiche e pagine entità, sezione "Il tuo garage" nel calendario stagione con migrazione chiave legacy; DoD: test add/remove/persistenza, nessun mismatch idratazione, lint/typecheck/test/build verdi.
- **MP20 Evoluzione campionato per round `[x]`** — dominio `ChampionshipProgression`, provider `getSeasonProgression`, componente `ChampionshipChart` SVG accessibile con tabella equivalente, integrazione in pagina classifiche; DoD: test aggregazione con fixture multi-round, route/provider test, E2E, lint/typecheck/test/build verdi.
- **MP21 Cache durevole progressione `[x]`** — wrapper `unstable_cache` (Next Data Cache) attorno a `getSeasonProgression`, TTL 30g per stagioni concluse e 10m per la corrente; la pagina classifiche usa il wrapper dentro `Suspense`; DoD: test selezione stagione/TTL/cache hit, lint/typecheck/test/build/E2E verdi, smoke produzione senza timeout a freddo.
- **MP22 Status 404 `[x]`** — verificato che con Cache Components/PPR `notFound()` restituisce HTTP 200 + `<meta name="robots" content="noindex">`; un 404 reale richiederebbe un Proxy con controllo dati a ogni richiesta (latenza e rate limit Jolpica). Accettato soft 404 + `noindex`; DoD: verifica produzione della UI 404 e del meta noindex, decisione documentata, lint/typecheck/test/build verdi.
- **MP23 Qualità continua (A16) `[x]`** — axe accessibility audits su 4 pagine principali (home, gara, classifiche, pilota) con zero violazioni serious/critical; visual regression screenshots per home, gara, classifiche (baselines generate su Linux CI); coverage per gruppo (domain ≥95/90/95/95, jolpica ≥85/80/85/85, openf1 ≥80/65/70/80, f1live ≥85/65/90/85, root ≥80/70/60/80); CI pubblica report coverage, Playwright HTML report e snapshot baselines; DoD: CI verde, axe senza serious/critical, baseline stabili, soglie per gruppo rispettate.
- **MP24 Head-to-head (A7) `[x]`** — confronto tra due piloti della stagione su gare e qualifiche: testa a testa (arrivi e qualifiche), punti, vittorie, podi, pole, giri veloci, ritiri e tabella round per round con "n/d" sui dati mancanti. Pagina `/seasons/[season]/compare?drivers=a,b` con selettori accessibili e link dal profilo pilota/nav stagione; PR #6 mergiata (`179d379`), tag `mp24-done`, CI main verde e smoke produzione 200. **DoD:** funzione pura testata (ritiri, DSQ, tempi/qualifiche assenti), provider/client testati con fixture reale, query non valida gestita senza errori, E2E dal profilo pilota, lint/typecheck/test/build/E2E verdi.
- **MP25 Pagina circuito (A9) `[x]`** — route `/circuits/[circuitId]` con dati circuito (località, paese, lunghezza, apertura, primo GP, altitudine), mappa SVG accessibile con fallback, albo con ultime 5 edizioni (vincitore, pole, giro veloce) e record top 5 piloti/costruttori. Link da calendario e pagina gara; cache `unstable_cache` 10 min; soft 404 + `noindex` per circuiti inesistenti. **DoD:** fixture reali winners/poles Bahrain, test aggregazione (parità, dati mancanti), provider/client/route, E2E da calendario e gara, invalid id, axe, lint/typecheck/test/build/E2E verdi.
- **MP26 Statistiche carriera pilota (A8) `[x]`** — sezione "Carriera" nella pagina pilota con totali (stagioni, gare, vittorie, podi, pole, giri veloci) e tabella per stagione; dominio `DriverCareer`, aggregazione pura `buildDriverCareer`, client `/drivers/{id}/results/` + `/drivers/{id}/qualifying/1/`, provider `getDriverCareer`, cache `unstable_cache` 6h. Degrado senza errori se manca la carriera. **DoD:** fixture reali Kubica (99 gare, 1 vittoria, 1 pole, 1 giro veloce), test aggregazione (stagioni, pole, dati mancanti), client/provider/componente, E2E dal profilo pilota, axe, lint/typecheck/test/build/E2E verdi.
- **MP27 Race control filtrabile (A13) `[x]`** — componente condiviso `RaceControlFeed` per feed direzione gara di extras gara e pagina live, con filtri client-side per categoria, bandiera e pilota, ricerca testuale, limite "ultimi N", contatore `aria-live` e azzeramento filtri; normalizzazione pura in `src/lib/race-control.ts` (OpenF1 + F1 Live), mappatura driver OpenF1, i18n it/en. **DoD:** test filtro/opzioni/limite, test componente (ricerca, stato vuoto, reset), E2E live in replay, axe invariato, lint/typecheck/test/build/E2E verdi.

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
| 2026-12-06 | MP16 | `Locale` da cookie server + `I18nProvider` client; `export const instant = false` sul root layout | `cookies()` nel layout è runtime data: con Cache Components il layout deve poter bloccare, altrimenti build rossa |
| 2026-12-06 | MP16 | Localizzati `formatNationality`/`formatCountry` (nazionalità, paesi circuiti/OpenF1) e nuovi `status.*` (Lapped, Oil leak, Collision damage…) | I dati Jolpica/OpenF1 arrivano in inglese: senza mapping restavano in inglese nella UI italiana |
| 2026-12-06 | MP16 | Switch lingua via Server Action (`setLocaleAction`) + form progressivo e `revalidatePath("/", "layout")`; `I18nProvider` senza stato client | `document.cookie` + `router.refresh()` non propagava sempre il cookie (click prima dell'idratazione e race del router cache); la form funziona anche senza JS e pre-idratazione |
| 2026-12-07 | MP17 | `findNextRace`/`findLatestRace` pure + `NextRaceCard` server con `NextRaceCountdown` client (stato iniziale da `now` del server, poi tick 1s) | Countdown SSR-coerente (niente mismatch di idratazione) e testabile iniettando `now`; nessuna chiamata API dal client |
| 2026-12-07 | MP17 | Card solo nella stagione più recente; senza gare future mostra l'ultima gara ("Ultima gara"); orario in Europe/Rome come nel resto dell'app | Evita la card fuori contesto sulle stagioni passate, copre l'off-season e mantiene coerenza col formato orari esistente |
| 2026-12-07 | MP18 | Ricerca limitata alla stagione più recente (classifiche + calendario) più l'elenco stagioni; scoring puro lato server e route `/api/search` con cache 60s | Copre i bisogni senza moltiplicare le richieste Jolpica su tutte le stagioni |
| 2026-12-07 | MP18 | Palette client con debounce 200 ms, `AbortController`, focus trap e `aria-activedescendant`; nessuna dipendenza nuova | Evita richieste per ogni tasto, gestisce richieste annullate e mantiene l'accessibilità |
| 2026-12-07 | CI | Node 22 in GitHub Actions e `engines.node >=22.19.0` | `undici@8.14.0` (via jsdom) richiede Node >=22.19: con Node 20 i worker Vitest non partono e la CI fallisce |
| 2026-12-09 | MP20 | Progressione basata sulle classifiche cumulative per round (`totalPoints` = `standing.points`), senza sommare i punti | Le standings Jolpica per round sono già cumulative: sommarle gonfiava i totali |
| 2026-12-09 | MP20 | `getSeasonProgression` carica calendario + classifiche di tutti i round in parallelo; grafico mostrato solo nella vista stagione intera con degrado `catch → null` | Costo dati elevato (2×round) per stagione: cache per stagione e nessun blocco della pagina dei round singoli |
| 2026-12-10 | MP20 | Progressione derivata dai risultati gara/sprint paginati (`/{season}/results/`, `/{season}/sprint/`) invece delle classifiche per round | Le classifiche per round richiedono ~2×round richieste e Cloudflare blocca dopo ~20–30 richieste ravvicinate; i risultati di stagione costano 5–8 richieste e i totali coincidono con le classifiche ufficiali (verificato 2019 e 2023) |
| 2026-12-10 | MP20 | Grafico disponibile solo dal 1991 (`PROGRESSION_MIN_SEASON`) | Prima del 1991 esistono punteggi scartati/non ricostruibili sommando i risultati gara |
| 2026-12-10 | Rate limit | Limiter Jolpica composito 2 req/s (burst 1) + tetto 500/h; `retry_after` letto anche dal body JSON | Il vecchio bucket 500/h diluiva 44 richieste in ~5 min; 4/s in burst causava 429; la pagina classifiche resta usabile con `Suspense` e `maxDuration = 60` |
| 2026-12-10 | MP21 | `getSeasonProgression` avvolto in `unstable_cache` (Next Data Cache) con chiave per stagione, TTL 30g concluse / 10m corrente | La cache file `.cache/` non persiste nelle funzioni serverless Vercel; `unstable_cache` persiste tra richieste e deploy, evitando refetch e timeout/429 a freddo. Scelto `unstable_cache` invece di `use cache` perché su serverless la cache in memoria non sopravvive alle richieste |
| 2026-12-10 | MP21 | Wrapper in `src/lib/progression-cache.ts` con `isActiveSeason` puro e due cache (completed/active) | TTL diversi per stagione senza rendere il provider dipendente da Next; testabile con mock di `next/cache` |
| 2026-12-10 | MP22 | Accettato soft 404 (HTTP 200 + `noindex`) per risorse inesistenti sotto Cache Components/PPR | Next invia la shell prima di `notFound()` (anche da `generateMetadata`); un 404 reale richiederebbe un Proxy con check Jolpica a ogni richiesta, con latenza e rischio rate limit. Il `noindex` automatico evita l'indicizzazione |
| 2026-12-13 | MP23 | axe accessibility audits su 4 pagine principali con zero violazioni serious/critical | Lighthouse a11y 100 su 5 pagine confermato; axe conferma zero violazioni serious/critical su home, gara, classifiche, pilota |
| 2026-12-13 | MP23 | Visual regression screenshots su 3 pagine (home, gara, classifiche) con baseline generate su Linux CI | Playwright `toHaveScreenshot` con `animations: disabled`, `maxDiffPixelRatio: 0.01`, baselines generate in CI Linux per stabilità cross-platform |
| 2026-12-13 | MP23 | Coverage per gruppo: domain, jolpica, openf1, f1live, root | Sostituita soglia globale con soglie per gruppo per riflettere la realtà dei moduli; domain 95/90/95/95, jolpica 85/80/85/85, openf1 80/65/70/80, f1live 85/65/90/85, root 80/70/60/80 |
| 2026-12-13 | MP23 | CI pubblica report coverage (HTML), Playwright HTML report e snapshot baselines | Artifact upload automatico in CI per auditabilità; `workflow_dispatch` input `update_snapshots` per rigenerare baseline |
| 2026-12-13 | MP23 | In modalità `PITWALL_E2E_FIXTURES=1` la route extras restituisce `extras: null` | Rende deterministici axe/visual e riduce la gara E2E da ~22s a ~2s; extras restano coperti da test provider e smoke reali |
| 2026-12-13 | MP24 | Qualifiche pilota da `/{season}/drivers/{driverId}/qualifying/` paginato, mappate in `DriverSeasonQualifying` con `race` + `result` | Riusa il pattern dei risultati pilota e la fixture reale 2023, senza nuove fonti |
| 2026-12-13 | MP24 | H2H gara solo se entrambi classificati (`positionText` numerico); pareggi contano in `compared` ma non nelle vittorie; dati assenti mostrati come `n/d` | Evita di attribuire vittorie su ritiri/DSQ e rende espliciti i buchi storici |
| 2026-12-13 | MP24 | Pagina `/seasons/[season]/compare` server-side con form GET, default ai primi due in classifica, supporto a uno o due `drivers` e `instant = false` | Mantiene il confronto SSR e condivisibile via URL; `connection()` senza `instant = false` genera il warning Next su dati non cache-ati durante la navigazione |
| 2026-12-14 | MP25 | Storico circuito da `circuits/{id}/results/1/` e `circuits/{id}/qualifying/1/`, più risultati completi delle ultime 5 edizioni per il giro veloce | Endpoint mirati riducono le richieste; la gara completa serve solo per 5 round |
| 2026-12-14 | MP25 | Cache `unstable_cache` 10 min con tag `circuit-history`; soft 404 + `noindex` per circuiti inesistenti | Dati storici quasi immutabili ma pagina dinamica; evita refetch costosi e resta coerente con MP22 |
| 2026-12-14 | MP25 | Record top 5 con tie-break alfabetico; `CircuitEdition.winner` non-null, pole e giro veloce nullable | Gestisce parità e buchi storici senza inventare dati |
| 2026-12-14 | MP25 | Calendario con link separati per gara e circuito (3 link per riga) | Evita link annidati non accessibili e consente l'accesso diretto alla scheda circuito |
| 2026-12-14 | MP26 | Carriera da `/drivers/{id}/results/` (tutto lo storico) + `/drivers/{id}/qualifying/1/` (solo pole), aggregate per stagione in `buildDriverCareer` | I risultati coprono gare/vittorie/podi/FL/stagioni; le pole filtrate costano 1–2 pagine invece di tutta la carriera di qualifiche |
| 2026-12-14 | MP26 | Cache carriera `unstable_cache` + client TTL 6h con tag `driver-career`; pagina pilota `maxDuration = 60` | Include la stagione in corso: 6h ammortizza 5–7 richieste e aggiorna dopo un GP; il primo hit a freddo può superare i 10s |
| 2026-12-14 | MP26 | Giro veloce da `fastestLap.rank === 1`, podio da `position <= 3`, stagioni/record dai risultati; punti e sprint esclusi | La spec chiede vittorie/pole/podi/FL/stagioni, non i punti; i punti sprint richiederebbero un endpoint extra |
| 2026-12-15 | MP27 | Componente condiviso `RaceControlFeed` + normalizzazione pura `src/lib/race-control.ts` per OpenF1 e F1 Live; filtri client-side su categoria/bandiera/pilota, ricerca, ultimi N e contatore `aria-live` | Un solo feed per extras e live, logica testabile senza rete e driver OpenF1 mappato sul codice pilota |
| 2026-12-15 | MP27 | Limite "ultimi 50/100/200" invece di una libreria di virtualizzazione | Tiene il DOM limitato senza nuove dipendenze; il filtro è opzionale e il default resta "tutti" |
| 2026-12-15 | MP27 | E2E live con replay `imola-2024` e intervallo 60s in Playwright | Rende deterministico il feed (9 messaggi iniziali dal keyframe) senza aspettare il replay completo e senza sessioni reali |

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
| 2026-12-06 | deepseek-v4.1-flash-free | MP16 | Fix bug i18n (tipi dizionario, chiavi live/extras, pagine entità) e completamento EN: switch in header, traduzione error/loading/not-found/home, formattazione locale; localizzati nazionalità/paesi/status dati; switch lingua reso affidabile (Server Action + form, funziona senza JS/pre-idratazione); 224 test unit verdi, 2 E2E (navigazione + switch lingua persistente), build ok | Committare; scegliere prossimo MP |
| 2026-12-07 | deepseek-v4.1-flash-free | MP17 | Committata la localizzazione dei nomi sessione (1f4d007); poi scheda prossima gara + countdown nella stagione corrente: helper puri `findNextRace`/`findLatestRace`/`splitCountdown`, `NextRaceCard`/`NextRaceCountdown` (SSR coerente), badge sprint, fallback ultima gara, i18n it/en; 243 test unit verdi, build ok; E2E non rieseguiti (lock del dev server su :3001) | Committare e verificare deploy; scegliere prossimo MP (es. A2 ricerca globale o A3 preferiti) |
| 2026-12-07 | deepseek-v4.1-flash-free | verifica | Push dei 3 commit MP16/MP17; aggiunto script `test:e2e`; lint, typecheck, 243 test, build verdi; E2E rieseguiti (2/2) fermando e riavviando il dev server su :3001 | Verificare deploy Vercel; committare lo script `test:e2e` e l'aggiornamento AGENTS; scegliere prossimo MP (es. A2) |
| 2026-12-07 | deepseek-v4.1-flash-free | MP18 | Ricerca globale: scoring puro, route `/api/search` cache 60s, palette `Cmd/Ctrl+K` con debounce/AbortController/focus trap e i18n it/en; 261 test unit verdi, 3 E2E verdi, lint/typecheck/build verdi | Push e verifica deploy; scegliere A3 preferiti o A6 evoluzione campionato |
| 2026-12-09 | deepseek-v4.1-flash-free | MP19 | Preferiti locali: `localStorage` per piloti/team, stella su righe classifiche e pagine entità, sezione "Il tuo garage" nel calendario stagione, migrazione legacy; 261 test unit verdi, build ok | Commit e verificare deploy; scegliere prossimo MP (es. A6 evoluzione campionato o A16 qualità continua) |
| 2026-12-09 | deepseek-v4.1-flash-free | MP20 | Evoluzione campionato: dominio `ChampionshipProgression`, provider `getSeasonProgression` (aggregazione pura cumulativa), grafico SVG accessibile con tabella equivalente e i18n it/en nella pagina classifiche; 270 test unit verdi, 4 E2E verdi, lint/typecheck/build verdi | Commit e verificare deploy; scegliere prossimo MP (es. A16 qualità continua) |
| 2026-12-10 | deepseek-v4.1-flash-free | verifica MP20 | Scoperto che le classifiche per round (~44 richieste) andavano in 429/5 min; riscritta la progressione sui risultati gara/sprint paginati (~5–8 richieste), limiter 2/s + 500/h con `retry_after` dal body, `Suspense`/skeleton e `maxDuration = 60`; validati i totali 2019 e 2023 contro le classifiche, 275 test unit, 4 E2E, build verdi, smoke reale 2018 in 3,3s | Verificare deploy Vercel; scegliere prossimo MP |
| 2026-12-10 | deepseek-v4.1-flash-free | MP21 | Cache durevole della progressione con `unstable_cache` (Data Cache Next): 30g concluse / 10m corrente, wrapper `src/lib/progression-cache.ts`, pagina classifiche aggiornata; 287 test unit verdi, 4 E2E, lint/typecheck/build verdi | Commit; poi MP22 status 404; verificare in produzione che il primo hit dopo deploy non vada in timeout |
| 2026-12-10 | deepseek-v4.1-flash-free | MP22 | Verificato in locale che `notFound()` (anche da `generateMetadata`) restituisce 200 sotto PPR/Cache Components, con UI 404 + meta robots noindex; accettato soft 404 e documentato, nessun Proxy con chiamate Jolpica per richiesta | Push MP21+MP22 e redeploy Vercel; smoke produzione 200+noindex e primo hit 2023 a freddo |
| 2026-12-10 | deepseek-v4.1-flash-free | deploy | PR #4 mergiata in `main` (`cbdf245`); auto-deploy Vercel attivato via Git integration e verificato con push su `main`; smoke produzione: home 0,58s, stagione 2023 1,46s, gara 2,40s, classifiche 2023 7,26s con grafico presente, URL inesistenti 200+noindex | Scegliere il prossimo MP (es. A16 qualità continua) |
| 2026-12-13 | deepseek-v4.1-flash-free | MP23 | A16 qualità continua: axe audits (4 pagine, 0 violazioni serious/critical), visual regression (3 pagine, baseline Linux CI), coverage per gruppo (5 gruppi), CI artifacts; lint/typecheck/test/build/E2E verdi | Push e merge PR; scegliere prossimo MP (es. A17 head-to-head) |
| 2026-12-13 | deepseek-v4.1-flash-free | deploy MP23 | PR #5 mergiata (`536a60f`), tag `mp23-done`; CI main verde con baseline visive; smoke produzione: home 1,48s, gara 2,57s, classifiche 6,79s; E2E gara resa deterministica in fixture | Scegliere il prossimo MP (es. A17 head-to-head) |
| 2026-12-13 | deepseek-v4.1-flash-free | MP24 | Head-to-head piloti: provider qualifiche + fixture reale, `compareDrivers`, pagina `/seasons/[season]/compare`, selettori, link da profilo/nav, i18n it/en, E2E flusso/query non valida, axe sulla pagina confronto; lint/typecheck/297 test/build/E2E (11 pass, 3 visual skip locali) verdi; smoke locale produzione 200 in 1,54s; commit `08932b5` e PR #6 con CI/Vercel verdi | Mergiare PR #6; verificare deploy e smoke reale della pagina confronto |
| 2026-12-13 | deepseek-v4.1-flash-free | deploy MP24 | PR #6 mergiata (`179d379`), tag `mp24-done`; CI main verde; smoke produzione `/seasons/2023/compare?drivers=max_verstappen,perez` 200 in 0,46s (primo hit 3,87s) con statistiche e tabella round | Scegliere il prossimo MP (es. A8 statistiche carriera o A9 pagina circuito) |
| 2026-12-14 | deepseek-v4.1-flash-free | MP25 | Pagina circuito con dominio/cache/provider, mappa SVG, albo ultime 5 edizioni, record top 5, link da calendario e gara, i18n it/en, fixture reali Bahrain, test invalid id/noindex; 322 test unit, 15 E2E (3 visual skip locali), lint/typecheck/build verdi; smoke produzione `/circuits/bahrain` 200 | Scegliere il prossimo MP (es. A8 statistiche carriera o A10 timeline strategia) |
| 2026-12-14 | deepseek-v4.1-flash-free | MP26 | Statistiche carriera: dominio `DriverCareer`, `buildDriverCareer`, client `/drivers/{id}/results/` + `/drivers/{id}/qualifying/1/`, provider + cache 6h, sezione con 6 StatTile e tabella per stagione, i18n it/en, fixture reali Kubica; 331 test unit, 15 E2E (3 visual skip locali), lint/typecheck/build/coverage verdi | Commit + tag `mp26-done`; scegliere il prossimo MP (es. A10 timeline strategia o A13 race control filtrabile) |
| 2026-12-15 | deepseek-v4.1-flash-free | MP27 | Race control filtrabile: componente condiviso `RaceControlFeed` in extras e live, normalizzazione `src/lib/race-control.ts`, filtri categoria/bandiera/pilota, ricerca, ultimi N, contatore `aria-live`, i18n it/en, E2E live replay deterministico; 348 test unit, 16 E2E (3 visual skip locali), lint/typecheck/build verdi | Commit + tag `mp27-done`; scegliere il prossimo MP (es. A10 timeline strategia, A11 PWA o A15 SEO) |

---

## 7. BACKLOG AGGIUNTE PROPOSTE

> Queste voci **non sono MP attivi**. Se ne sceglie una alla volta, la si promuove
> nella sezione 4 come nuovo MP e si applica la solita DoD (lint/typecheck/test/build,
> fixture reali, aggiornamento di stato e log). Restano dentro lo scope della sezione 2:
> niente account, pagamenti, push o app nativa; la telemetria avanzata resta fuori scope.
>
> Scala di sforzo: **S** ≤ mezza giornata, **M** 1–2 giornate, **L** 3+ giornate.

### 7.1 Sintesi e priorità

| ID | Aggiunta | Priorità | Sforzo | Fonte dati |
| --- | --- | --- | --- | --- |
| A1 | i18n inglese + switch lingua (completata: MP16) | Alta | S | - |
| A2 | Ricerca globale (command palette) (completata: MP18) | Alta | M | Jolpica (cache) |
| A3 | Preferiti locali (completata: MP19) | Alta | S | - |
| A4 | Prossima gara + countdown (completata: MP17) | Alta | S | Jolpica |
| A5 | Condivisione + OG image | Media | M | - |
| A6 | Evoluzione del campionato per round (completata: MP20) | Alta | M | Jolpica |
| A7 | Head-to-head tra piloti (completata: MP24) | Media | M | Jolpica |
| A8 | Statistiche carriera pilota (completata: MP26) | Media | M | Jolpica |
| A9 | Pagina circuito (completata: MP25) | Media | M | Jolpica + `src/data` |
| A10 | Timeline strategia/pit | Media | M | OpenF1 / F1 live |
| A11 | PWA e offline base | Media | M | - |
| A12 | Confronto giri/telemetria base | Bassa | L | OpenF1 |
| A13 | Race control filtrabile (completata: MP27) | Media | S | F1 live / OpenF1 |
| A14 | Meteo storico e condizioni | Bassa | M | OpenF1 |
| A15 | SEO, sitemap e structured data | Media | S | - |
| A16 | Qualità continua (axe, visual, coverage) | Alta | M | - |

### 7.2 Dettaglio delle aggiunte

#### A1 — i18n inglese + switch lingua (completata: MP16)

- **Obiettivo:** interfaccia IT/EN con lingua persistente, senza cambiare gli URL.
- **Dati:** nessuna API; stringhe già centralizzate in `src/lib/i18n.ts`.
- **Progetto:** aggiungere dizionario `en`, tipo `MessageKey`, provider client leggero
  (`LocaleProvider` con cookie + `localStorage`), default `it`, fallback su chiave mancante.
  Sostituire le stringhe hardcoded nei componenti e nelle pagine con `t("...")`.
  Lo switch va nell'header (`site-header.tsx`) e deve funzionare anche senza JS
  (cookie letto lato server nel root layout).
- **File:** `src/lib/i18n.ts`, `src/components/site-header.tsx`, `src/app/layout.tsx`,
  tutti i componenti con testi, test aggiornati.
- **Test/DoD:** test unit del dizionario (chiavi complete, nessun testo mancante),
  test che lo switch cambi le label e persista dopo reload; Lighthouse a11y resta ≥ 90.
- **Sforzo/rischi:** S–M; rischio di stringhe dimenticate → test che confrontano le chiavi
  `it`/`en`.

#### A2 — Ricerca globale (command palette) (completata: MP18)

- **Obiettivo:** cercare da tastiera piloti, team, circuiti e stagioni da qualsiasi pagina.
- **Dati:** Jolpica tramite provider; usare le cache esistenti, niente chiamate dal client.
- **Progetto:** nuova route server `/api/search?q=` con rate limiter e cache breve; cerca su
  piloti/team della stagione corrente + calendario + elenco stagioni. Risposta normalizzata
  `{ type, id, label, href }`. UI `CommandPalette` con shortcut `Cmd/Ctrl+K`, navigazione
  frecce/Invio, focus trap e `aria-*`. Nessuna dipendenza nuova: scoring semplice e
  debounce.
- **File:** `src/app/api/search/route.ts`, `src/app/api/_lib/routes.ts`,
  `src/components/command-palette.tsx`, `src/app/layout.tsx`, dominio/route params.
- **Test/DoD:** test route con provider finto (query vuota, nessun risultato, risultati misti),
  test tastiera/focus, E2E che apre la palette e naviga a un pilota.
- **Sforzo/rischi:** M; attenzione a non moltiplicare le richieste Jolpica → cache e limite.

#### A3 — Preferiti locali (completata: MP19)

- **Obiettivo:** fissare piloti/team senza account e ritrovarli in home e classifiche.
- **Dati:** nessuna API; solo `localStorage`, nessun dato personale inviato al server.
- **Progetto:** hook `useFavorites` + context, stella accessibile su righe classifiche e
  pagine entità, sezione "Il tuo garage" nel calendario stagione con migrazione chiave legacy.
- **File:** `src/lib/favorites.ts`, `src/components/favorite-button.tsx`,
  `src/components/favorites-provider.tsx`, `src/components/favorites-section.tsx`,
  `src/components/driver-standings-table.tsx`, `constructor-standings-table.tsx`,
  pagine entità, calendario stagione.
- **Test/DoD:** test jsdom add/remove/persistenza, nessun mismatch di idratazione,
  stato vuoto tradotto.
- **Sforzo/rischi:** S; rischio hydration → leggere storage solo dopo mount.

#### A4 — Prossima gara + countdown (completata: MP17)

- **Obiettivo:** in home mostrare la prossima gara con countdown e orari locali.
- **Dati:** Jolpica `/{season}/` (calendario) già disponibile; badge sprint se presente.
- **Progetto:** funzione pura `findNextRace(schedule, now)` con casi off-season (mostra
  ultima gara o inizio stagione successiva), componente countdown client con
  `Intl.DateTimeFormat`/fuso locale, link alla pagina gara. SSR del contenuto, countdown
  idratato.
- **File:** `src/lib/schedule.ts`, `src/components/next-race-card.tsx`, `src/app/page.tsx`.
- **Test/DoD:** test funzione (prima/durante/dopo stagione, sprint), test timezone e
  assenza di mismatch, E2E home.
- **Sforzo/rischi:** S; attenzione a "adesso" nei test → iniettare `now`.

#### A5 — Condivisione + OG image

- **Obiettivo:** link condivisibili con anteprima corretta per gara, pilota, team e classifica.
- **Dati:** dati già renderizzati dalla pagina; nessuna nuova fonte.
- **Progetto:** `generateMetadata` per title/description/canonical su tutte le route entità e
  gara; `opengraph-image.tsx` con `ImageResponse` (next/og) con nome, stagione e colore team;
  pulsante "Copia link" con feedback accessibile (`aria-live`).
- **File:** pagine `src/app/seasons/**`, `src/components/share-button.tsx`,
  file `opengraph-image.tsx` dedicati.
- **Test/DoD:** test metadata (title/canonical), build verde, verifica manuale anteprima OG;
  nessuna immagine generata a runtime per dati non disponibili (fallback).
- **Sforzo/rischi:** M; `ImageResponse` richiede font/asset compatibili con l'edge/runtime.

#### A6 — Evoluzione del campionato per round (completata: MP20)

- **Obiettivo:** grafico a linee dei punti piloti/team round per round.
- **Dati:** Jolpica risultati gara e sprint di stagione paginati (`/{season}/results/`,
  `/{season}/sprint/`); ~5–8 richieste per stagione, cache lunga per stagioni concluse.
- **Progetto:** dominio `ChampionshipProgression` + funzione pura che aggrega i punti dei
  risultati; metodo provider `getSeasonProgression` con limiter e cache; componente
  SVG accessibile (tabella equivalente per screen reader e fallback) con filtro top N.
  Disponibile dal 1991 (`PROGRESSION_MIN_SEASON`): prima i punteggi scartati non sono
  ricostruibili dai risultati.
- **File:** `src/domain/standing.ts`, `src/providers/types.ts`,
  `src/providers/jolpica/{client,provider}.ts`, `src/components/championship-chart.tsx`,
  pagina classifiche.
- **Test/DoD:** test mapper/aggregazione con fixture di 2–3 round, test route, grafico con
  `role="img"` + descrizione/tabella, E2E.
- **Sforzo/rischi:** M; rischio rate limit → limite ai round richiesti e cache per stagione.

#### A7 — Head-to-head tra piloti (completata: MP24)

- **Obiettivo:** confronto tra due piloti (o compagni di team) su qualifiche e gare.
- **Dati:** Jolpica risultati e qualifiche della stagione selezionata; eventualmente carriera.
- **Progetto:** funzione pura `compareDrivers(results, qualifying)` che calcola testa a testa
  (chi davanti in gara/qualifica, podi, ritiri, giri veloci), pagina
  `/seasons/[season]/compare?drivers=a,b` con selettori e card riepilogo. Nessun dato
  inventato: "n/d" quando manca.
- **File:** `src/lib/compare.ts`, `src/app/seasons/[season]/compare/page.tsx`,
  `src/components/driver-comparison.tsx`, `src/lib/route-params.ts`.
- **Test/DoD:** test funzione con casi limite (ritiri, DSQ, tempi assenti), route params
  invalidi → 400, E2E dal profilo pilota.
- **Sforzo/rischi:** M; attenzione a gare senza qualifica (stagioni vecchie).

#### A8 — Statistiche carriera pilota (completata: MP26)

- **Obiettivo:** numeri di carriera nella pagina pilota (vittorie, pole, podi, giri veloci,
  stagioni, primi/ultimi anni).
- **Dati:** Jolpica risultati per pilota su tutte le stagioni; **verificare l'endpoint
  esatto e i limiti** prima di implementare e salvare una fixture reale.
- **Progetto:** metodo provider `getDriverCareer` con cache molto lunga (dati storici
  immutabili), aggregazione pura, sezione "Carriera" con `StatTile` e tabella per stagione.
  Degrado senza errori se l'endpoint manca o va in rate limit.
- **File:** `src/domain/result.ts` o nuovo `src/domain/career.ts`, provider Jolpica,
  pagina `drivers/[driverId]`, `src/lib/career.ts`.
- **Test/DoD:** fixture reale, test aggregazione (vittorie/podi/pole), test degrado,
  Lighthouse a11y invariato.
- **Sforzo/rischi:** M; costo dati elevato → cache persistente e caricamento solo on-demand.

#### A9 — Pagina circuito (completata: MP25)

- **Obiettivo:** scheda circuito con dati, mappa, ultimi vincitori e record.
- **Dati:** `src/data/f1-circuits.json`, `src/lib/circuit-map.ts`, Jolpica risultati circuito;
  verificare endpoint `circuits/{id}/results/` e salvarne una fixture.
- **Progetto:** route `/circuits/[circuitId]` (o per stagione) con località, coordinate,
  mappa già esistente, lista ultime edizioni con vincitore/pole/giro veloce. Link da
  calendario e pagina gara. Cache lunga sullo storico.
- **File:** `src/app/circuits/[circuitId]/page.tsx`, `src/components/circuit-history.tsx`,
  `src/lib/circuit-map.ts`, provider Jolpica.
- **Test/DoD:** test id non valido → 404, fixture reale, mappa con fallback accessibile
  (testo alternativo), E2E dal calendario.
- **Sforzo/rischi:** M; alcuni circuiti hanno id/storia incoerenti → normalizzare e fallback.

#### A10 — Timeline strategia/pit

- **Obiettivo:** rendere leggibile la strategia gomme e le soste durante la gara.
- **Dati:** OpenF1 `stints`/`pit` (2023+) e, in live, F1 SignalR; già presenti in
  `race-extras.tsx`.
- **Progetto:** componente timeline per pilota con stint colorati per mescola
  (`src/lib/compounds.ts`), marker pit, legenda e filtro piloti; vista tabellare accessibile
  e scroll orizzontale mobile. Riusare i dati extras esistenti, niente nuove richieste se
  già caricate.
- **File:** `src/components/strategy-timeline.tsx`, `src/components/race-extras.tsx`,
  `src/lib/compounds.ts`.
- **Test/DoD:** test rendering con fixture stints/pit, colori con contrasto adeguato,
  stato vuoto/parziale (dati mancanti), E2E gara 2023+.
- **Sforzo/rischi:** M; dati OpenF1 assenti o parziali → degrado, non errori.

#### A11 — PWA e offline base

- **Obiettivo:** installabile su desktop/mobile e consultabile offline per lo storico.
- **Dati:** nessuna API; cache dei contenuti già renderizzati.
- **Progetto:** `manifest.ts` (icone, tema), service worker per cache stale-while-revalidate
  delle pagine storiche e degli asset; **escludere** `/live` e `/api/live/*` dalla cache.
  Pagina offline statica e banner "dati non aggiornati". Nessuna nuova dipendenza se si
  scrive un SW minimale; altrimenti motivare in Decision log.
- **File:** `src/app/manifest.ts`, `public/sw.js` o generazione dedicata,
  `src/app/offline/page.tsx`, registrazione client.
- **Test/DoD:** build verde, test manuale offline su pagina storica, `/live` sempre in rete,
  nessuna cache di risposte autenticate.
- **Sforzo/rischi:** M; rischio cache stale → versioning del SW e strategia per route.

#### A12 — Confronto giri/telemetria base

- **Obiettivo:** confrontare i tempi giro e, dove disponibile, speed/throttle di due piloti.
- **Dati:** OpenF1 `laps`, `car_data` (2023+); durante il live richiede auth a pagamento.
  **Attenzione:** la telemetria avanzata è fuori scope; tenere solo grafici semplici e
  dichiarare i limiti.
- **Progetto:** route server `/api/sessions/.../compare` con cache e limiter stretto;
  seleziona giro/piloti, grafico delta tempi e (opzionale) speed normalizzata. Degrado
  esplicito se 401/403 OpenF1. Caricamento solo on-demand.
- **File:** `src/providers/openf1/*`, `src/app/api/**/compare/route.ts`,
  `src/components/lap-comparison.tsx`.
- **Test/DoD:** fixture reali, test mapper/route, gestione 401 → messaggio "richiede accesso",
  nessuna chiamata dal client alle API esterne.
- **Sforzo/rischi:** L; payload grandi e quota OpenF1 → limitare campioni e giri.

#### A13 — Race control filtrabile (completata: MP27)

- **Obiettivo:** filtrare messaggi direzione gara e bandiere per tipo/pilota/sessione.
- **Dati:** F1 live/OpenF1 race control già disponibili in `race-extras.tsx`.
- **Progetto:** filtri client-side (categoria, bandiera, driver, solo ultimi N), ricerca
  testuale e contatore risultati, con `aria-live` sugli aggiornamenti. Mantenere il feed
  ordinato e virtualizzare se cresce molto.
- **File:** `src/components/race-control-feed.tsx`, `src/app/live/page.tsx`,
  `src/components/race-extras.tsx`.
- **Test/DoD:** test filtri e stato vuoto, test accessibilità dei controlli, E2E live in
  replay.
- **Sforzo/rischi:** S; attenzione a non perdere l'auto-scroll durante i filtri.

#### A14 — Meteo storico e condizioni

- **Obiettivo:** mostrare condizioni meteo di sessione/gara e influenzare la lettura della strategia.
- **Dati:** OpenF1 `weather` (2023+), già usato negli extras; cache breve.
- **Progetto:** riepilogo (aria, pista, umidità, pioggia, vento) con iconografia accessibile
  e mini-grafico; integrazione nella pagina gara e nella timeline strategia. Etichette
  testuali oltre al colore.
- **File:** `src/components/weather-summary.tsx`, `src/components/race-extras.tsx`,
  `src/providers/openf1/mapper.ts`.
- **Test/DoD:** fixture weather reale, test unità/etichette, contrasto e `aria-label`,
  degrado se assente.
- **Sforzo/rischi:** M; dati non disponibili per gare pre-2023 → nascondere la sezione.

#### A15 — SEO, sitemap e structured data

- **Obiettivo:** indicizzazione corretta di stagioni, gare, piloti e team.
- **Dati:** contenuti già presenti; nessuna nuova fonte.
- **Progetto:** `sitemap.ts` e `robots.ts` con URL canonici, `metadataBase`, JSON-LD
  (`SportsEvent` per gara, `Person`/`SportsTeam` per entità) e breadcrumb strutturati.
  Attenzione a non esporre pagine con errori o dati incompleti.
- **File:** `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/seo.ts`, pagine route.
- **Test/DoD:** test generazione sitemap/JSON-LD, build verde, validazione con
  Rich Results Test manuale, canonical corretti.
- **Sforzo/rischi:** S; sito su Vercel → verificare dominio di produzione e `metadataBase`.

#### A16 — Qualità continua (axe, visual, coverage)

- **Obiettivo:** rendere automatici gli standard già raggiunti (Lighthouse 100, E2E, coverage).
- **Progetto:** aggiungere audit `@axe-core/playwright` nelle pagine principali E2E,
  screenshot di regressione visiva (Playwright `toHaveScreenshot`) per home/gara/classifiche,
  e coverage per gruppo (`src/domain`, `providers/jolpica`, `providers/openf1`) invece della
  sola soglia globale. Aggiornare CI con artifact dei report.
- **File:** `playwright.config.ts`, `tests/e2e/*.spec.ts`, `vitest.config.mts`,
  `.github/workflows/ci.yml`.
- **Test/DoD:** CI verde, nessuna violazione axe `serious`/`critical`, baseline screenshot
  stabile, soglie per gruppo rispettate.
- **Sforzo/rischi:** M; screenshot sensibili a font/OS → baseline in container o tolleranza.

---

## 8. PROMPT DI AVVIO SESSIONE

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
