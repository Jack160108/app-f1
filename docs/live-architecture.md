# Live Architecture Design Document (MP12)

## 1. Overview
Design for real-time Formula 1 data display using OpenF1 live data during race weekends.

## 2. Data Sources
- **OpenF1 Historical**: Free, no auth, 2023+ sessions, laps, car telemetry, pit stops, weather
- **OpenF1 Live (Paid)**: Requires OAuth2 authentication, provides real-time positions, lap times, intervals, race control messages, flags
- Data available from 2023 season onwards

## 3. Authentication
- OAuth2 access token via `POST api.openf1.org/token`
- Credentials (`OPENF1_USERNAME`, `OPENF1_PASSWORD`) stored in `.env.local` only
- Token expires after 3600 seconds (1 hour)
- Token refreshed automatically before expiry
- All API calls include `Authorization: Bearer <token>` header

## 4. Rate Limits
- **Free tier**: 3 req/s, 30 req/min (REST); unauthenticated requests blocked during live sessions
- **Sponsor tier**: 6 req/s, 60 req/min (REST)
- **MQTT/WebSocket**: 10 concurrent connections (Sponsor tier)
- **Recommendation**: Use SSE or MQTT/WebSocket for live data, avoid polling during sessions

## 5. Transport Mechanism
### 5.1 SSE (Server-Sent Events) - Recommended
- Server-side polling of OpenF1 `/sessions` endpoint
- SSE connection from server to client via `/api/live/stream`
- Automatic reconnection with exponential backoff
- Fallback to last known data if connection lost
- Simpler implementation, built into Next.js

### 5.2 WebSocket / MQTT
- Direct connection to `mqtt.openf1.org:8883` (TLS) or `wss://mqtt.openf1.org:8084/mqtt`
- More complex setup, requires MQTT client library
- Higher concurrency (10 simultaneous connections on sponsor tier)
- Use case: when real-time push is critical and SSE limitations exist

### 5.3 Decision: SSE
- Chosen as default transport for MP13-MP14
- Reasons:
  - Simpler implementation within Next.js App Router
  - Built-in reconnection handling
  - Sufficient for position/interval updates (~3s delay acceptable)
  - No external dependencies (no MQTT client needed)
  - Fallback to polling if SSE fails
- WebSocket/MQTT available as alternative if SSE proves insufficient

## 6. LiveSnapshot Domain Model
Defined in `src/domain/live-snapshot.ts`:

```typescript
interface Position {
  driverId: string;
  position: number;
  timeGap: string | null;        // Gap to leader (e.g. "+15.237")
  fastestLap: Timing | null;     // Fastest lap time data
  interval: string | null;        // Interval to next car
}

interface LiveSnapshot {
  sessionKey: number;
  meetingKey: number;
  sessionName: string;           // "Race", "Qualifying", "Sprint"
  sessionType: string;
  dateStart: string;
  dateEnd: string;
  year: number;
  positionCount: number;
  lastUpdate: string;            // ISO timestamp of last update
  positions: Position[];         // Current positions array
  weather: WeatherData | null;  // Current weather conditions
  flags: string[];               // ["green", "yellow", "red", etc.]
  messages: string[];            // Race control messages
}
```

## 7. API Routes
### 7.1 `GET /api/live` - Session Status
- Returns current session state: `active`, `completed`, `not_started`, `unknown`
- If no session is live, returns the next upcoming session
- Validates OPENF1 credentials, returns 401 if missing/invalid

### 7.2 `GET /api/live/stream` - SSE Stream
- Server-Sent Events endpoint
- Polls OpenF1 sessions/laps data at interval configurable via env
- Emits `LiveSnapshot` updates when data changes
- Headers: `Cache-Control: no-cache, no-store, must-revalidate`
- Client can connect via `EventSource` or custom wrapper

### 7.3 Credentials Management
- `OPENF1_USERNAME` and `OPENF1_PASSWORD` in `.env.local`
- Never committed to git (in `.gitignore`)
- Server-side only: credentials never exposed to browser
- Fallback: if no credentials provided, app shows historical data only

## 8. Replay/Mock Mode
### 8.1 Purpose
- Develop and test live features without weekend of gara
- No paid OpenF1 subscription needed
- Use recorded session data as if it were live

### 8.2 Implementation
- `GET /api/live/replay?file=/path/to/fixture.json`
- Loads recorded session data from `tests/fixtures/openf1/`
- Emits updates at configurable speed multiplier (1x, 2x, 10x realtime)
- Acts as same data source as live mode for UI components
- Testable with Vitest using mocked SSE events

### 8.3 Fixture Data
- `tests/fixtures/openf1/sessions-2023.json`
- `tests/fixtures/openf1/drivers-1140.json`
- Additional fixtures as needed for laps, weather, pit stops

## 9. Error Handling
- 401 Unauthorized: credentials missing/invalid, show historical data only
- 429 Too Many Requests: respect `Retry-After` header, exponential backoff
- Connection lost: automatic reconnection, display "stale" data with warning
- Token expired: refresh automatically, seamless transition
- Session ended: gracefully transition to historical/next session view

## 10. UI Considerations
- `/live` page shows session status (active/inactive/upcoming)
- Live position table with driver positions, gaps, intervals
- Flag/banner area showing current race conditions (green/yellow/red)
- Message feed for race control updates
- "Connection lost" state with "Reconnect" button
- Fallback: if no session live, shows last race and next event schedule

## 11. Migration Path
- MP12: Design doc approved, LiveSnapshot type defined
- MP13: LiveProvider implementation with auth, SSE stream
- MP14: UI live page with reconnection, fallback, indicators
- MP15: Deploy with environment variables, monitor errors