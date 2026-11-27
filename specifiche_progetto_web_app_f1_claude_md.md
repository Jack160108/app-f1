# Project Specification: F1 Stats Web App

## 1. Ruolo e Contesto
Agisci come un **Senior Full-Stack Web Developer** specializzato in applicazioni moderne e data visualization.
L'obiettivo è sviluppare una Web App responsive dedicata alla visualizzazione delle statistiche dei campionati di Formula 1 utilizzando i dati gratuiti dell'API **OpenF1** (`https://api.openf1.org/v1/`).

**Profilo dello sviluppatore:** Conoscenze base di programmazione ad oggetti (Java), alle prime armi con lo sviluppo web moderno. Spiega le scelte architetturali in modo chiaro e commenta i passaggi chiave del codice.

---

## 2. Obiettivi SMART del Progetto
* **Specifico (Specific):** Creare un sito web interattivo dove gli utenti possono selezionare una stagione (dal `2023` al `2026`), visualizzare il calendario dei Gran Premi e consultare le classifiche Piloti e Costruttori aggiornate dopo ogni gara.
* **Misurabile (Measurable):**
  * 2 viste principali funzionanti: **Calendario Stagione** e **Dettaglio Gran Premio (Classifiche)**.
  * Integrazione corretta degli endpoint OpenF1 (`meetings`, `sessions`, `championship_drivers`, `championship_teams`, `drivers`).
  * Zero errori `429 (Too Many Requests)` grazie a un sistema di caching e accodamento delle richieste.
* **Raggiungibile (Achievable):** Architettura frontend-first semplice da avviare in locale e deployabile gratuitamente (es. Vercel o Netlify), senza database esterni per l'MVP.
* **Rilevante (Relevant):** Interfaccia veloce, mobile-first (ottimizzata per smartphone e desktop) con design moderno a tema motorsport (Dark Mode di default).
* **Temporizzato (Time-bound):** Sviluppo suddiviso in fasi incrementali (MVP entro 4 settimane).

---

## 3. Stack Tecnologico
* **Framework:** React (con Vite) + TypeScript *(o Next.js App Router, privilegiando la semplicità di setup)*.
* **Styling:** Tailwind CSS (tema scuro motorsport, accenti rosso F1 `#E10600` e grigi antracite).
* **Data Visualization (Fase successiva):** Predisporre i componenti per integrare `Recharts`.
* **Gestione Stato & Caching:** Custom hook / servizio dedicato con cache in memoria + `localStorage`.

---

## 4. Vincoli Tecnici Cruciali (OpenF1 API)

### ⚠️ Rate Limit (Regola Critica)
* Il piano gratuito di OpenF1 consente massimo **3 richieste al secondo** e **30 richieste al minuto** (senza API key, solo dati post-sessione).
* **Requisito obbligatorio:** Implementare un servizio API (`src/services/openf1.ts`) che:
  1. Salvi le risposte in cache (`localStorage` con TTL / scadenza) per evitare chiamate ripetute.
  2. Gestisca una coda o un breve ritardo (`delay`) se vengono effettuate più chiamate consecutive (es. recupero classifica piloti + info piloti + classifica costruttori).
  3. Gestisca in modo elegante gli stati di `loading`, `error` (incluso eventuale fallback su errore `429`) e `empty data` (es. gare future non ancora disputate).

### Flusso degli Endpoint
1. **Lista Gran Premi per anno:**
   `GET https://api.openf1.org/v1/meetings?year={year}`
2. **Recupero `session_key` della Gara principale:**
   `GET https://api.openf1.org/v1/sessions?meeting_key={meeting_key}&session_name=Race`
3. **Classifica Piloti post-gara:**
   `GET https://api.openf1.org/v1/championship_drivers?session_key={session_key}`
4. **Classifica Costruttori post-gara:**
   `GET https://api.openf1.org/v1/championship_teams?session_key={session_key}`
5. **Anagrafica Piloti (nomi, acronimi, team, colori):**
   `GET https://api.openf1.org/v1/drivers?session_key={session_key}`

---

## 5. Roadmap e Stato Avanzamento

### Fase 1: Setup e Calendario Stagione (MVP Parte 1)
- [ ] Inizializzazione progetto (Vite + React + TypeScript + Tailwind CSS).
- [ ] Creazione modelli TypeScript (`Meeting`, `Session`, `DriverStanding`, `TeamStanding`, `Driver`).
- [ ] Implementazione servizio `openf1.ts` con caching e protezione rate-limit.
- [ ] Vista Principale: Header, selettore anno (`2023` - `2026`) e griglia responsiva dei Gran Premi con data, circuito e paese.

### Fase 2: Dettaglio Gran Premio e Classifiche (MVP Parte 2)
- [ ] Navigazione verso la vista/pagina di dettaglio cliccando su un Gran Premio.
- [ ] Recupero automatico della `Race` session e visualizzazione delle tabelle **Classifica Piloti** e **Classifica Costruttori**.
- [ ] Gestione dei GP futuri (mostrare un messaggio chiaro se la gara non è ancora stata disputata).

### Fase 3: Statistiche Avanzate e Grafici (Post-MVP)
- [ ] Integrazione di `Recharts` per visualizzare l'andamento dei punti durante la stagione.
- [ ] Confronto tempi sul giro (`GET /v1/laps`) tra due piloti selezionati.

---

## 6. Istruzioni per l'Assistente AI (Primo Prompt)
Quando ti viene chiesto di iniziare il progetto, fornisci in ordine:
1. La **struttura delle cartelle** consigliata.
2. I **comandi da terminale** per creare il progetto e installare le dipendenze.
3. Il **codice completo e commentato** per completare la **Fase 1** e la **Fase 2**, assicurandoti che sia subito compilabile e privo di placeholder mancanti.