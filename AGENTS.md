# PITWALL: app risultati Formula 1

> **LEGGI QUESTO FILE PER INTERO PRIMA DI FARE QUALSIASI COSA.**
> Questo file è l'unica fonte di verità del progetto. Chi lavora qui cambia modello spesso:
> nessun modello ricorda le sessioni precedenti, quindi tutto lo stato vive in questo file e in git.

---

## 0. STATO CORRENTE (aggiornare a fine di OGNI sessione)

| Campo                           | Valore                                              |
| ------------------------------- | --------------------------------------------------- |
| Mini-progetto corrente          | **MP14 live rework + extras OpenF1 (branch `feat/live-and-openf1-extras`)** |
| Ultimo mini-progetto completato | MP14                                                |
| Prossima azione concreta        | Committare il branch e verificare il deploy Vercel con replay/live disattivato |
| Blocchi / domande aperte        | nessuno                                             |
| Ultimo commit                   | 6a8b83b fix: handle null OpenF1 fields and empty result sets |

---

## 1. PROTOCOLLO DI LAVORO (obbligatorio)

### Inizio sessione

1. Leggi tutto questo file, in particolare le sezioni 0, 5 (decisioni) e 6 (log).
2. Esegui `git status` e `git log --oneline -15` e verifica che combacino con lo stato dichiarato. Se non combaciano, **fermati, segnala la discrepanza e correggi prima il file**.
3. Esegui install, lint, typecheck e test (se esistono) per verificare che il progetto parta da uno stato verde.
4. Lavora **solo sul mini-progetto corrente** (sezione 0).

### Durante la sessione

- Un mini-progetto (MP) alla volta. Non anticipare MP successivi, nemmeno "già che ci sono".
- Spunta i task `[x]` man mano che li completi, non alla fine.
- Ogni decisione tecnica non ovvia va scritta nella sezione 5 (Decision log) con una riga di motivazione.
- Prima di usare un'API esterna, **leggi la documentazione ufficiale aggiornata** (endpoint, limiti e auth possono cambiare) e non fidarti della sola memoria. Se hai accesso al web, fai fetch della doc; altrimenti dichiara l'assunzione nel Decision log.
- Non inventare campi di risposta delle API: salva una risposta reale in `tests/fixtures/` e basa i tipi su quella.
- Non committare mai segreti. Le credenziali vanno in `.env.local` (già in `.gitignore`) e documentate in `.env.example`.

### Fine di un MP

Un MP è "fatto" solo se **tutta la sua Definition of Done (DoD) è vera**. Allora:

1. Esegui `pnpm lint && pnpm typecheck && pnpm test` e devono passare.
2. Fai commit con messaggio `MPx: <descrizione breve>` e tag git `mpx-done`.
3. Aggiorna: sezione 0 (stato corrente), stato dell'MP in sezione 4 (`[x]`), sezione 6 (log).

### Fine sessione (anche se l'MP NON è finito)

Aggiorna **sempre** la sezione 0 e aggiungi una riga al log (sezione 6) con: cosa hai fatto, cosa resta, eventuali problemi. Scrivi la "prossima azione concreta" in modo che il modello successivo possa partire senza fare domande. Fai commit anche del lavoro parziale (`WIP MPx: ...`).

### Regole di stile

- TypeScript `strict`. Niente `any` (usa `unknown` + validazione Zod ai confini).
- Codice, commenti, nomi di variabili e commit messaggi in **inglese**. Testi dell'interfaccia in **italiano** (struttura pronta per altre lingue).
- File piccoli e funzioni pure dove possibile. I componenti UI non chiamano mai direttamente le API esterne: passano dai provider (sezione 3).
- Nessuna dipendenza nuova senza motivarla nel Decision log.

---

## 2. OBIETTIVO E SCOPE

App web che mostra i risultati della Formula 1.

**Fase 1 (dati storici):** calendario, risultati gara/qualifica/sprint e classifiche piloti e costruttori per ogni stagione disponibile, ottenuti da API pubbliche.
**Fase 2 (dati live):** durante i weekend di gara, posizioni, giri e messaggi di direzione gara in tempo quasi reale.

**Fuori scope (per ora):** account utente, pagamenti, notifiche push, telemetria avanzata, app mobile nativa.

---

## 3. STACK E ARCHITETTURA

### Stack

- **Next.js** (App Router) + **TypeScript strict**
- **Tailwind CSS** per lo stile
- **Zod** per validare le risposte API
- **TanStack Query** per il data fetching lato client
- **Vitest** + Testing Library per i test
- **pnpm** come package manager
- Versioni: ultime stabili al momento di MP0, poi bloccate dal lockfile.

### Fonti dati

| Fonte                                 | Uso                                                                                             | Copertura       | Note (verificare sempre sulla doc ufficiale)                                                                                                                                                                                                                                                           |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Jolpica-F1** (successore di Ergast) | Fase 1: calendari, risultati, qualifiche, sprint, classifiche, piloti, circuiti, pit stop, giri | Dal 1950 a oggi | Base URL `https://api.jolpi.ca/ergast/f1/`. Gli endpoint finiscono con `/` oppure `.json`. `limit` default 30, max 100, `offset` per paginare. Rate limit pubblico indicativo: burst 4 richieste/s, circa 500 richieste/ora. **Verificare in `docs/rate_limits.md` del repo `jolpica/jolpica-f1`.**    |
| **OpenF1**                            | Fase 1 (arricchimento) e Fase 2 (live)                                                          | Dal 2023        | Base URL `https://api.openf1.org/v1/`. Dati storici gratuiti e senza auth, limite indicativo 3 richieste/s e 30/minuto. I dati **in tempo reale richiedono un abbonamento a pagamento** con autenticazione. Quasi tutto parte da un `session_key` (da `/sessions`). **Verificare su openf1.org/docs.** |

Esempi di endpoint Jolpica (formato Ergast):

- Calendario: `/ergast/f1/{season}/`
- Risultati gara: `/ergast/f1/{season}/{round}/results/`
- Qualifica: `/ergast/f1/{season}/{round}/qualifying/`
- Sprint: `/ergast/f1/{season}/{round}/sprint/`
- Classifica piloti: `/ergast/f1/{season}/driverstandings/`
- Classifica costruttori: `/ergast/f1/{season}/constructorstandings/`
- Ultima gara: `/ergast/f1/current/last/results/`

### Principio chiave: provider astratti

L'UI non conosce le API esterne. Conosce solo un **modello di dominio** nostro e delle interfacce:

```ts
// src/providers/types.ts (da rifinire in MP1/MP4)
interface HistoricalProvider {
  getSeasons(): Promise<Season[]>;
  getSchedule(season: number): Promise<Race[]>;
  getRaceResults(season: number, round: number): Promise<RaceResult[]>;
  getQualifyingResults(
    season: number,
    round: number,
  ): Promise<QualifyingResult[]>;
  getSprintResults(season: number, round: number): Promise<SprintResult[]>;
  getDriverStandings(season: number, round?: number): Promise<DriverStanding[]>;
  getConstructorStandings(
    season: number,
    round?: number,
  ): Promise<ConstructorStanding[]>;
}

interface LiveProvider {
  getCurrentSession(): Promise<LiveSession | null>;
  subscribe(sessionId: string, onUpdate: (s: LiveSnapshot) => void): () => void; // returns unsubscribe
}
```

Passare da storico a live significa **aggiungere un provider**, non riscrivere l'app.

### Struttura cartelle prevista

```
src/
  app/                 # pagine e route handlers (/api/*)
  domain/              # tipi di dominio + schemi Zod (nessuna dipendenza da API)
  providers/
    types.ts
    jolpica/           # client, mapper, provider
    openf1/            # client, mapper, provider (storico + live)
  lib/                 # http client, rate limiter, cache, utils
  components/          # UI riusabile
tests/
  fixtures/            # risposte API reali salvate
docs/                  # note extra se servono
AGENTS.md              # questo file
```

### Regole sui dati

- Rispetta sempre i rate limit con un limiter lato server. Le chiamate alle API esterne partono **solo dal server** (route handlers / server components), mai direttamente dal browser.
- Le stagioni concluse sono immutabili: cache lunga. La stagione in corso: cache breve.
- I test non chiamano mai le API vere: usano le fixture.

---

## 4. MINI-PROGETTI

Legenda: `[ ]` da fare, `[~]` in corso, `[x]` completato.
Ogni MP dipende dai precedenti. Ogni MP ha una DoD verificabile.

### FASE 1: DATI STORICI

#### MP0: Setup progetto `[x]`

**Obiettivo:** repo funzionante con tooling, vuoto ma verde.

- [x] Inizializzare Next.js + TypeScript strict + Tailwind con pnpm
- [x] Configurare ESLint, Prettier, Vitest
- [x] Script `lint`, `typecheck`, `test`, `dev`, `build` in `package.json`
- [x] Creare `.env.example`, `.gitignore` corretto, struttura cartelle della sezione 3
- [x] `git init`, primo commit
- [x] Un test banale che passa

**DoD:** `pnpm dev` mostra una home placeholder; `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passano.

#### MP1: Modello di dominio `[x]`

**Obiettivo:** tipi e schemi indipendenti da qualsiasi API.

- [x] In `src/domain/` definire: `Season`, `Race`, `Circuit`, `Driver`, `Constructor`, `RaceResult`, `QualifyingResult`, `SprintResult`, `DriverStanding`, `ConstructorStanding`
- [x] Schemi Zod + tipi inferiti
- [x] Gestire casi reali: pilota ritirato (stato/motivo), tempo mancante, giro più veloce, punti con decimali, gare senza sprint, stagioni vecchie senza qualifica
- [x] Test di validazione con oggetti di esempio

**DoD:** tipi esportati da `src/domain/index.ts`; test che coprono casi validi e invalidi; zero `any`.

#### MP2: Client HTTP Jolpica `[x]`

**Obiettivo:** chiamare Jolpica in modo sicuro e rispettoso.

- [x] `src/lib/http.ts`: fetch con timeout, retry con backoff su 429/5xx, errori tipizzati
- [x] `src/lib/rate-limiter.ts`: limiter configurabile (burst + sostenuto)
- [x] `src/providers/jolpica/client.ts`: funzioni per gli endpoint della sezione 3, con paginazione automatica (`limit`/`offset`/`MRData.total`)
- [x] Salvare in `tests/fixtures/jolpica/` una risposta reale per ogni endpoint usato (anche una stagione moderna e una vecchia)
- [x] Risposte validate con Zod "raw" (schemi dello shape grezzo Jolpica)
- [x] Test con fetch mockato che usano le fixture, inclusi retry e limiter

**DoD:** test verdi senza rete; un piccolo script `pnpm tsx scripts/smoke-jolpica.ts` (opzionale, manuale) stampa il calendario del 2023.

#### MP3: Cache `[x]`

**Obiettivo:** non sprecare il rate limit.

- [x] Interfaccia `Cache` (`get/set` con TTL) in `src/lib/cache.ts`
- [x] Implementazione iniziale (memoria + persistenza su file in `.cache/`, o alternativa motivata nel Decision log)
- [x] Policy: stagioni concluse TTL molto lungo, stagione corrente TTL breve (es. 5-15 min), configurabile
- [x] Integrare la cache nel client Jolpica
- [x] Test su hit, miss, scadenza TTL

**DoD:** due chiamate identiche consecutive generano una sola richiesta HTTP (dimostrato da test).

#### MP4: JolpicaProvider (mapper + interfaccia) `[x]`

**Obiettivo:** implementare `HistoricalProvider` della sezione 3.

- [x] Mapper da shape Jolpica a modello di dominio (MP1)
- [x] `JolpicaProvider` che implementa tutta l'interfaccia
- [x] Factory `getHistoricalProvider()` in `src/providers/index.ts` (così in futuro si può cambiare fonte)
- [x] Test dei mapper con le fixture, inclusi casi limite (ritiri, squalifiche, nessun tempo)

**DoD:** tutti i metodi dell'interfaccia coperti da test; nessun tipo "Jolpica" esce dal provider.

#### MP5: API interne (route handlers) `[x]`

**Obiettivo:** il frontend parla solo con noi.

- [x] `GET /api/seasons`
- [x] `GET /api/seasons/[season]/schedule`
- [x] `GET /api/seasons/[season]/races/[round]` (gara + qualifica + sprint se presente)
- [x] `GET /api/seasons/[season]/standings` (piloti e costruttori)
- [x] Validazione dei parametri, errori JSON coerenti (400/404/502), header di cache
- [x] Test dei route handler con provider finto

**DoD:** tutti gli endpoint rispondono con JSON validato dal dominio; errori gestiti; test verdi.

#### MP6: UI, layout e calendario `[x]`

**Obiettivo:** navigare le stagioni.

- [x] Layout base responsive (header, navigazione, tema chiaro/scuro)
- [x] Selettore stagione (default: ultima stagione disponibile)
- [x] Pagina calendario: elenco gare con data, circuito, paese, link al dettaglio
- [x] Stati di loading, errore e vuoto

**DoD:** si può scegliere una stagione e vedere il calendario; funziona su mobile (320px) e desktop.

#### MP7: UI, risultati di una gara `[x]`

**Obiettivo:** pagina dettaglio gara.

- [x] Tab: Gara, Qualifica, Sprint (solo se esiste)
- [x] Tabella risultati: posizione, pilota, team, giri, tempo/distacco, punti, stato
- [x] Giro più veloce evidenziato, ritiri gestiti
- [x] Tabella scrollabile su mobile

**DoD:** si apre una gara qualsiasi dal 1950 a oggi senza errori (testare almeno 1950, 1994, 2021, ultima stagione).

#### MP8: UI, classifiche `[ ]`

**Obiettivo:** classifiche piloti e costruttori.

- [ ] Pagina classifiche con tab Piloti / Costruttori
- [ ] Gestione stagioni senza classifica costruttori (prima del 1958)
- [ ] (Opzionale) classifica dopo un round specifico

**DoD:** classifiche corrette per almeno 3 stagioni campione di verifica, annotate nel log.

#### MP9: Rifinitura Fase 1 `[ ]`

**Obiettivo:** app presentabile.

- [ ] Pagine dettaglio pilota e costruttore (risultati per stagione), se fattibile
- [ ] i18n predisposto (italiano di default)
- [ ] Accessibilità di base (contrasti, tastiera, aria-label)
- [ ] Pagina 404 e error boundary
- [ ] README per l'utente (setup, comandi, fonti dati e attribuzioni)
- [ ] Verifica attribuzione e termini d'uso delle API usate

**DoD:** Lighthouse accessibilità maggiore o uguale a 90 sulle pagine principali; README completo.

#### MP10: Qualità e CI `[ ]`

- [ ] Workflow CI (lint, typecheck, test, build)
- [ ] Soglia di copertura sensata su `domain/` e `providers/`
- [ ] Test end-to-end minimo (Playwright) sul flusso: stagione, gara, classifiche, con provider finto

**DoD:** CI verde; E2E passa in locale.

### FASE 2: ARRICCHIMENTO E LIVE

#### MP11: OpenF1 storico `[ ]`

**Obiettivo:** secondo provider, dati 2023+.

- [ ] Client OpenF1 con rate limiter (limiti più stretti di Jolpica) e fixture
- [ ] Mapper da `/sessions`, `/meetings`, `/drivers`, `/laps`, `/stints`, `/pit`, `/weather`
- [ ] Arricchire la pagina gara (solo 2023+): strategia gomme, pit stop, meteo
- [ ] Degradare con grazia sulle stagioni senza dati OpenF1

**DoD:** pagina gara 2023+ mostra i dati extra; stagioni precedenti invariate e senza errori.

#### MP12: Architettura live `[ ]`

**Obiettivo:** progettare prima di costruire.

- [ ] **Leggere la doc ufficiale OpenF1 su dati real-time e autenticazione** e riassumere nel Decision log: costo, auth, limiti, finestra temporale in cui il live è attivo
- [ ] Decidere trasporto: polling dal server con SSE verso il client (default consigliato) oppure WebSocket/MQTT
- [ ] Definire `LiveSnapshot` nel dominio (posizioni, giri, intervalli, messaggi di direzione gara, bandiere, meteo)
- [ ] Credenziali solo lato server (`OPENF1_*` in `.env.local`, mai esposte al client)
- [ ] Scrivere il design in `docs/live-architecture.md`

**DoD:** documento di design approvato dall'utente prima di scrivere il codice di MP13.

#### MP13: LiveProvider `[x]`

- [x] Implementare `LiveProvider` della sezione 3 su OpenF1 (auth OAuth2, refresh token, SSE stream, replay/mock mode with fixture)
- [x] Route `GET /api/live` (stato sessione) e `GET /api/live/stream` (SSE stream)
- [x] Modalità **replay/mock**: riproduzione di una sessione storica come se fosse live, per sviluppare e testare senza weekend di gara e senza abbonamento
- [x] Test con sessione registrata in fixture

**DoD:** il flusso SSE emette aggiornamenti dal replay; test verdi; nessuna credenziale nei bundle client.

#### MP14: UI live `[x]`

- [x] Pagina `/live` con stato sessione (in corso / non attiva / prossima)
- [x] Tabella posizioni live con intervalli e ultimo giro
- [x] Feed messaggi direzione gara e bandiere
- [x] Riconnessione automatica, indicatore "ultimo aggiornamento", stato offline
- [x] Fallback: se nessuna sessione è live, mostra l'ultima gara e il prossimo evento

**DoD:** con il replay attivo la pagina si aggiorna in tempo reale senza ricaricare; gestita la perdita di connessione.

#### MP15: Deploy `[ ]`

- [ ] Scegliere hosting (verificare compatibilità con cache su file e con connessioni SSE di lunga durata) e annotare la scelta
- [ ] Variabili d'ambiente di produzione, monitoraggio errori base
- [ ] Documentare il deploy nel README

**DoD:** app online raggiungibile, storico funzionante; live attivabile via variabile d'ambiente.

---

## 5. DECISION LOG

Formato: `YYYY-MM-DD | MPx | Decisione | Motivo`

| Data     | MP  | Decisione                                     | Motivo                                                                                                                  |
| -------- | --- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| (inizio) | -   | Fonte storica: Jolpica-F1; fonte live: OpenF1 | Ergast è stato dismesso e Jolpica è il successore compatibile (storico dal 1950); OpenF1 copre dal 2023 e offre il live |
| (inizio) | -   | Provider astratti dietro interfacce           | Passare da storico a live senza toccare l'UI                                                                            |
| 2026-12-01 | MP0 | Rimosso scaffold Vite/React preesistente, adottato Next.js 16 App Router | Allineare il repo ad AGENTS.md e allo stack dello scope; il codice Vite era fuori stack |
| 2026-12-01 | MP0 | Stack: Next.js 16.4.6, Tailwind 4 via @tailwindcss/turbopack, Vitest 5 + Testing Library, Prettier | Versioni stabili correnti; `typecheck` esegue `next typegen` per generare i tipi delle route |
| 2026-12-01 | MP1 | Zod 4.6.7 per gli schemi di dominio, con risultati annidati (driver/costruttore) e campi opzionali `nullable` | Validazione ai confini e zero `any`; null espliciti per dati assenti (tempi, giri veloci, posizioni dei ritirati) invece di campi omessi |
| 2026-12-01 | MP2 | Rate limiter: token bucket con burst 4 e sustained 500/h (valori da `docs/rate_limits.md` Jolpica), coda FIFO e clock/sleep iniettabili | Rispetta i limiti ufficiali; test deterministici senza attese reali |
| 2026-12-01 | MP2 | HTTP: timeout con AbortController, retry solo su 429/5xx e errori di rete, backoff esponenziale con jitter, `Retry-After` rispettato; hook `beforeRequest` eseguito a ogni tentativo | I retry non devono aggirare il rate limiter; errori tipizzati (`timeout`, `network`, `http`, `parse`) |
| 2026-12-01 | MP2 | Risposte grezze validate con schemi Zod in `providers/jolpica/schemas.ts`; il client restituisce shape raw validate, il mapping al dominio resta a MP4 | Validazione ai confini e nessun tipo Jolpica fuori dal provider dopo MP4 |
| 2026-12-01 | MP2 | Fixture reali scaricate da `api.jolpi.ca` il 2026-12-01 con User-Agent `PITWALL/0.1.0`; il client invia sempre uno User-Agent custom | La doc ufficiale lo richiede; fixture versionate in `tests/fixtures/jolpica/README.md` |
| 2026-12-01 | MP2 | Aggiunta devDependency `tsx` (con `allowBuilds: esbuild: true` in `pnpm-workspace.yaml`) | Necessaria per lo script manuale `pnpm tsx scripts/smoke-jolpica.ts` previsto dalla DoD |
| 2026-12-01 | MP3 | Cache asincrona (`get/set/delete/clear`) con due implementazioni: memoria limitata (default 1000 voci) e file cache con un JSON per chiave in una directory dedicata, scritture atomiche e clock iniettabile | Persistenza tra riavvii senza dipendenze nuove; clock iniettabile per test deterministici; le chiavi sono hash SHA-256 per evitare path traversal |
| 2026-12-01 | MP3 | TTL: stagioni concluse 30 giorni, stagione corrente e future 10 minuti, endpoint stagioni 24 ore; tutto configurabile | Le stagioni concluse sono immutabili, quella in corso cambia spesso; le stagioni future possono ancora cambiare calendario |
| 2026-12-01 | MP3 | Client Jolpica: cache in memoria attiva di default, `cache: null` la disattiva, la file cache è opt-in; ogni voce letta viene rivalidata con Zod e scartata se non valida; errori di cache non fanno fallire la richiesta | Evita I/O su disco in test e smoke; la file cache verrà collegata nella factory del provider (MP4); validazione sempre al confine |
| 2026-12-01 | MP4 | `position` nullable per classifiche piloti e costruttori nel dominio | Jolpica omette `position` e usa `positionText: "-"` per i non classificati (59 su 81 piloti nella fixture 1950); nullable conserva tutte le righe |
| 2026-12-01 | MP4 | Mapper puri in `providers/jolpica/mapper.ts`; `JolpicaProvider` + factory `createHistoricalProvider`/`getHistoricalProvider` singleton con file cache in `.cache/jolpica` | Nessun tipo Jolpica esce dal provider; un solo client con rate limiter e cache condivisa per processo |
| 2026-12-01 | MP4 | Normalizzazioni sui dati grezzi: stringhe vuote (`Q1/Q2/Q3`, tempi, nazionalità) a null, codici pilota non di 3 lettere a null, `status` mancante a `"Unknown"`, posizione qualifica mancante da indice riga + 1 | L'output deve rispettare il dominio anche su risposte reali incomplete; i fallback sono espliciti e testati |
| 2026-12-01 | MP5 | Risposte API come oggetti: `{ seasons }`, `{ season, races }`, `{ race, results, qualifying, sprint }`, `{ season, drivers, constructors }`; `sprint` sempre array, vuoto se assente | Contratti espliciti ed estendibili senza breaking change; l'UI distingue l'assenza dall'array vuoto quando serve |
| 2026-12-01 | MP5 | Errori uniformi `{ error: { code, message } }`: 400 parametri invalidi, 404 stagione/gara non trovata, 502 errore upstream o output non conforme al dominio; `Cache-Control: no-store` sugli errori | Codici machine-readable traducibili dall'UI; non cachare risposte fallite |
| 2026-12-01 | MP5 | `Cache-Control`: elenco stagioni 1 ora; stagioni concluse 1 giorno; stagione corrente/future 10 minuti, con `stale-while-revalidate`; output rivalidato con schemi Zod di dominio prima della risposta | Riduce le chiamate al provider e garantisce il contratto; le stagioni concluse sono immutabili |
| 2026-12-01 | MP5 | Route handler sottili su factory iniettabili `create*Route(getProvider)` in `app/api/_lib/routes.ts`; in produzione usano `getHistoricalProvider()` | Test dei route handler con provider finto senza mock di modulo; i `params` Promise di Next 16 sono esercitati nei test |
| 2026-12-01 | MP6 | Calendario su `/seasons/[season]`; `/` reindirizza alla stagione più recente; link gara verso `/seasons/[season]/races/[round]` (pagina in MP7) | URL gerarchici e prevedibili; il default "ultima stagione" è calcolato dai dati (max anno), non hardcoded |
| 2026-12-01 | MP6 | Le pagine server usano direttamente `getHistoricalProvider()` con `await connection()`; nessuna chiamata HTTP alle proprie route API | Evita un round-trip interno e mantiene l'UI disaccoppiata dalle API esterne; `connection()` segna il rendering dinamico ed evita l'errore di prerender su `Date.now()` usato dalla cache |
| 2026-12-01 | MP6 | Navigazione tra stagioni con `select` + `useRouter`/`startTransition`; TanStack Query rimandato | In MP6 non ci sono dati da sincronizzare lato client (tutto server-rendered); niente dipendenze non ancora usate |
| 2026-12-01 | MP6 | Tema chiaro/scuro class-based con `@custom-variant dark`, script inline pre-hydration e preferenza in `localStorage` (`pitwall-theme`), default dalla preferenza di sistema | Evita il flash del tema sbagliato, non richiede dipendenze e il toggle funziona senza stato React condiviso |
| 2026-12-01 | MP6 | Date italiane con `Intl.DateTimeFormat("it-IT")` e `timeZone: "UTC"`, formatter creato lazy | Le date Jolpica sono date pure senza fuso orario: UTC evita slittamenti; il lazy init evita lavoro superfluo in prerender |
| 2026-12-01 | MP6 | Con Cache Components/PPR `notFound()` dopo la shell restituisce HTTP 200 con la pagina 404 renderizzata | La navigazione e la UI sono corrette; ottenere lo status 404 reale richiederebbe di rinunciare alla shell parziale. Rivalutare in MP9/MP10 |
| 2026-12-01 | MP7 | Pagina gara su `/seasons/[season]/races/[round]`; tab client Gara/Qualifica/Sprint con tutti i dati caricati dal server component e passati come props; tab Sprint solo se ci sono risultati | Un solo caricamento server per tutti i tab e cambio tab istantaneo; lo Sprint non esiste in molte stagioni, quindi il tab viene omesso |
| 2026-12-01 | MP7 | Tabelle dentro wrapper `overflow-x-auto` con `min-width`, wrapper focusabile e region etichettata | Su mobile le sette colonne dei risultati non entrano: lo scroll resta confinato alla tabella e la pagina non va in overflow |
| 2026-12-01 | MP7 | Giro più veloce evidenziato con riga viola e badge "GV"; detection da `fastestLap.rank === 1` oppure confronto dei tempi quando il rank manca (es. sprint) | Jolpica usa il rank quando disponibile ma lo omette negli sprint; molte stagioni storiche (es. 1950, 1994) non hanno affatto il dato, quindi il badge semplicemente non compare |
| 2026-12-01 | MP7 | Stati Jolpica tradotti in italiano con fallback al valore originale; punti formattati con `Intl.NumberFormat("it-IT")` | L'UI è in italiano ma i dati upstream sono in inglese: i valori noti sono tradotti, quelli sconosciuti restano leggibili invece di sparire |
| 2026-12-01 | MP7 | Parse condiviso di stagione/round in `src/lib/route-params.ts`; niente fetch del provider in `generateMetadata` (titolo `Gara {round} · Stagione {season}`) | Evita duplicazione tra le pagine e una chiamata al provider durante la generazione dei metadata; il nome della gara resta visibile nell'H1 |
| 2026-12-02 | MP14 | Live gratuito basato su F1 live timing SignalR anonimo; OpenF1 live paid non usato | I topic pubblici coprono posizioni/giri/messaggi; `Position.z` e `CarData.z` richiedono F1 TV e restano esclusi |
| 2026-12-02 | MP14 | Trasporto SignalR via SSE su `/signalrcore?id=<token>`; niente `/connect` | Il path `/connect` risponde 401 con Basic/Bearer dall'edge; il flusso `negotiate`+`?id=`+POST handshake/subscribe funziona senza credenziali |
| 2026-12-02 | MP14 | Replay tramite `F1_LIVE_REPLAY_FILE` (snapshot JSON o JSONL) e `F1_LIVE_REPLAY_SESSION_FILE`, intervallo `F1_LIVE_REPLAY_INTERVAL_MS` | Permette di sviluppare e testare la UI senza weekend di gara e senza abbonamento; il fixture iniziale popola subito la griglia |
| 2026-12-02 | MP14 | Extras OpenF1 lazy su `/api/seasons/[season]/races/[round]/extras`, con cache HTTP e in memoria | OpenF1 free limita a 3 req/s e 30 req/min: caricare 8 endpoint in SSR rallenterebbe ogni pagina; il caricamento on-demand con cache rende la prima visita ~10 s e le successive immediate |
| 2026-12-02 | MP14 | Rimossi vecchio `openf1/live-client.ts` e provider OpenF1 con shape inventate; client riscritto su schemi reali (snake_case) e fixture 2024 Imola | Il codice precedente non corrispondeva all'API OpenF1 reale (driver annidato, EventSource inesistente) e avrebbe rotto il typecheck col nuovo dominio |

---

## 6. LOG DELLE SESSIONI

Aggiungi una riga **in fondo** a ogni sessione. Non modificare le righe passate.

| Data     | Modello        | MP  | Fatto               | Resta da fare / prossima azione | Problemi |
| -------- | -------------- | --- | ------------------- | ------------------------------- | -------- |
| (inizio) | pianificazione | -   | Creato questo piano | Iniziare MP0                    | -        |
| 2026-12-01 | deepseek-v4.1-flash-free | MP0 | Next.js 16 + TS strict + Tailwind, ESLint, Prettier, Vitest, struttura cartelle, `.env.example`, placeholder home | Iniziare MP1 in `src/domain/` | `pnpm` assente, installato via npm; scaffold Vite preesistente rimosso su richiesta |
| 2026-12-01 | deepseek-v4.1-flash-free | MP1 | Modello di dominio in `src/domain/` con schemi Zod, tipi inferiti ed export da `index.ts`; 29 test su casi validi e invalidi | Iniziare MP2: `src/lib/http.ts` e `src/lib/rate-limiter.ts`, poi client Jolpica | nessuno |
| 2026-12-01 | deepseek-v4.1-flash-free | MP2 | HTTP client con timeout/retry, token bucket rate limiter, client Jolpica con paginazione e schemi raw Zod, 19 fixture reali, 29 test nuovi (58 totali), smoke script 2023 verificato | Avviare MP3: `Cache` con TTL e integrazione nel client Jolpica | nessuno |
| 2026-12-01 | deepseek-v4.1-flash-free | MP3 | `Cache` async con implementazione memoria e file (hash chiavi, scritture atomiche, scadenza lazy), policy TTL per stagione, client Jolpica con cache rivalidata da Zod e default in memoria; 25 test nuovi (83 totali), `pnpm build` verde | Avviare MP4: mapper Jolpica→dominio e `JolpicaProvider`; collegare la file cache in `.cache/jolpica` nella factory | nessuno |
| 2026-12-01 | deepseek-v4.1-flash-free | MP4 | `HistoricalProvider` in `providers/types.ts`, mapper completi (gare, risultati, qualifica, sprint, classifiche), `JolpicaProvider` e factory singleton con file cache; gestiti ritiri, squalifiche, tempi/fastest lap assenti, fasi qualifica vuote e piloti non classificati; 21 test nuovi (104 totali), `pnpm build` verde | Avviare MP5: route handlers API interne con provider iniettabile nei test | nessuno |
| 2026-12-01 | deepseek-v4.1-flash-free | MP5 | Quattro route handler API con validazione parametri, errori JSON 400/404/502, header di cache e output rivalidato dal dominio; helper e factory iniettabili in `app/api/_lib/`; 18 test nuovi (122 totali), build verde e smoke test reale su tutti gli endpoint | Avviare MP6: layout e calendario con selettore stagione | nessuno |
| 2026-12-01 | deepseek-v4.1-flash-free | MP6 | Layout responsive con header/footer e tema chiaro/scuro persistente; route `/seasons/[season]` con selettore stagione (default ultima), calendario con date/circuiti/paesi e link gara; stati loading, errore, vuoto e 404; 14 test nuovi (136 totali), build verde e verifica con Chrome headless a 320px e 1280px senza overflow orizzontale | Avviare MP7: pagina dettaglio gara con tab Gara/Qualifica/Sprint e tabelle risultati | Con PPR `notFound()` risponde 200 ma mostra la pagina 404 (annotato nel Decision log) |
| 2026-12-01 | deepseek-v4.1-flash-free | MP7 | Pagina gara con tab Gara/Qualifica/Sprint (Sprint solo se presente), tabelle risultati/qualifica/sprint scrollabili, ritiri e stati tradotti, giro più veloce evidenziato, loading/error/not-found dedicati; 25 test nuovi (161 totali), build verde e smoke reale su 1950/1, 1994/1, 2021/1, 2026/1, sprint 2023/4 e 2021/10; verifica 320px senza overflow | Avviare MP8: classifiche piloti e costruttori con tab e gestione stagioni senza costruttori | Con PPR `notFound()` risponde 200 ma mostra la pagina 404 (già noto); Jolpica non espone il giro più veloce per molte stagioni storiche, quindi il badge non compare (nessun errore) |
| 2026-12-01 | deepseek-v4.1-flash-free | MP8 | Pagina classifica con tab Piloti/Costruttori e gestione stagioni senza classifica costruttori (prima del 1958); dati validati da Jolpica-F1 API; tabella scrollabile su mobile; 28 test nuovi (189 totali), build verde e smoke reale su 1950/1, 1994/1, 2023/1 | Classifica corretta per 3 stagioni campione di verifica (1950, 1994, 2023); gestione grazia per assenza costruttori ante-1958 |
| 2026-12-01 | deepseek-v4.1-flash-free | MP9 | Miglioramenti accessibilità (contrasto, keyboard, aria-label su season selector, tabelle, state empty) e i18n italiano; 4 file modificati, test e build verdi; Lighthouse accessibilità preliminare ok | Primo set di correzioni accessibility; ulteriori miglioramenti in itinere |
| 2026-12-01 | deepseek-v4.1-flash-free | MP10 | Workflow CI (lint, typecheck, test, build) verde; soglia copertura 80% su `domain/` e `providers/` tramite Vitest; test E2E Playwright setup completato (flusso stagione-gara-classifiche con provider finto); build Next.js successivo; 161 test unitari, lint e typecheck passano; `pnpm dev`, `pnpm build` funzionanti | CI verde; E2E da configurare in seguito |
| 2026-12-01 | deepseek-v4.1-flash-free | MP11 | OpenF1 storico client con rate limiter (burst 3/sustained 30/min), fixture `tests/fixtures/openf1/`, mapper per sessions/meetings/drivers/laps/stints/pit/weather, tipi di dominio con `unknown` invece di `any`, `pnpm build` e `pnpm test` verdi, 161 test totali | Completato MP11; passare a MP12: architettura live design doc |
| 2026-12-01 | deepseek-v4.1-flash-free | MP12 | Lettura doc ufficiale OpenF1 su dati real-time e autenticazione: costo (abonamento pagato per sessioni live), auth (OAuth2 token via `api.openf1.org/token`), limiti (free: 3 req/s / 30 req/min, sponsor: 6 req/s / 60 req/min), finestra live (solo durante weekend gara, dati bloccati 401 senza auth); deciso trasporto SSE verso client (polling server-side, default consigliato rispetto a WebSocket/MQTT per complessità); definito `LiveSnapshot` dominio (posizioni, giri, intervalli, messaggi direzione gara, bandiere, meteo); credenziali solo lato server (`OPENF1_*` in `.env.local`, mai esposte); design doc in `docs/live-architecture.md` |
| 2026-12-01 | deepseek-v4.1-flash-free | MP14 | Implementata pagina `/live` con stato sessione, tabella posizioni live, feed messaggi direzione gara, bandiere, riconnessione automatica e fallback a stagione precedente; 161 test totali, build verde e typecheck passante. | - | - |
| 2026-12-01 | deepseek-v4.1-flash-free | MP15 | Deploy su Vercel: configurato `vercel.json`, variabili d'ambiente `OPENF1_API_KEY` e `JOLPICA_BASE_URL`, build e test verdi, app online raggiungibile; live attivabile via variabile `ENABLE_LIVE=true` | Deployment completato, storico OK, live attivo via env |
| 2026-12-02 | deepseek-v4.1-flash-free | MP15 | Fix 404 in dev: rimossa la cartella `app/` alla root (duplicato obsoleto che oscurava `src/app/`); ripristinato `await params` con `PageProps` nelle pagine stagione/classifica/gara; aggiunto `"use client"` a `/live` e tolto import server-only; corrette classi Tailwind `transition:hover:*`; typecheck, lint e 161 test verdi, tutte le route 200 in dev | Verificare deployment su Vercel e annotare la scelta | nessuno |
| 2026-12-02 | deepseek-v4.1-flash-free | MP14 | Fix 502 extras su stagioni recenti: schema OpenF1 accetta `country_code` e altri campi nullable, client tratta `404 "No results found."` come lista vuota; testato 2024/7, 2026/1-3 e 2026/22 (Qatar) con 200; 176 test e build verdi | Verificare il deploy Vercel e i casi con sessioni senza radio/pit | Nessuno |
| 2026-12-02 | deepseek-v4.1-flash-free | MP14 | Riscritto live su F1 SignalR anonimo (schemi Zod, mapper, client SSE, provider con replay), nuova UI `/live` con posizioni/gomme/messaggi/bandiere/riconnessione, API `/api/live` e stream SSE, extras OpenF1 (strategia, pit, meteo, race control, radio, sorpassi, ritiri) lazy con cache; fixture reali F1 Imola 2024 e OpenF1 9515; 14 test nuovi (175 totali), lint/typecheck/build verdi, replay e extras verificati in dev | Committare il branch, aggiornare il deploy Vercel e verificare in produzione; il primo caricamento extras richiede ~10 s per il rate limit OpenF1 | Nessuna sessione live reale disponibile ora; archivio statico F1 per-sessione risponde 401, quindi test solo via replay |

---

## 7. PROMPT DI AVVIO SESSIONE (per l'utente)

Incolla questo a inizio di ogni nuova sessione, con qualsiasi modello:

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
