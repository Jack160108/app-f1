# Live Architecture

## 1. Overview

The live experience uses two free data sources:

1. **F1 official live timing** (`livetiming.formula1.com`) for in-session data:
   positions, laps, gaps, tyres, race control, flags and weather.
2. **OpenF1** (`api.openf1.org/v1/`) for delayed/historical enrichment:
   strategy, pit stops, race control history, team radio and overtakes.

OpenF1's real-time tier is paid and is not required. F1's anonymous SignalR
topics cover the live display; OpenF1 fills the data that becomes available
outside the live window (roughly 30 minutes after a session).

## 2. Source Details

| Source | Coverage | Auth | Limit |
| --- | --- | --- | --- |
| F1 live timing | Current race weekend | None for the public topics | Public, be conservative |
| OpenF1 historical | 2023+ | None | 3 req/s, 30 req/min |

F1 public topics used: `Heartbeat`, `SessionInfo`, `SessionStatus`,
`TimingData`, `TimingAppData`, `LapCount`, `LapSeries`, `DriverList`,
`RaceControlMessages`, `TrackStatus`, `WeatherData`, `WeatherForecast`,
`ExtrapolatedClock`, `TopThree`.

`Position.z` and `CarData.z` require an F1 TV token and are intentionally not
used.

## 3. Session Detection

`GET https://livetiming.formula1.com/static/SessionInfo.json` is the only
public static file currently available. It returns the latest session
(including a finished one). Per-session static archives return `401` in 2026,
so fixtures from `undercut-f1` are used for replay.

A session is considered live when its status is not completed/cancelled and the
current time is inside the start/end window (with a small pre/post margin).
The API returns the latest session with `isLive: false` when nothing is active.

## 4. Transport

The provider talks to the SignalR endpoint using SSE:

1. `POST /signalrcore/negotiate?negotiateVersion=1`
2. `GET /signalrcore?id=<connectionToken>` with
   `Accept: text/event-stream` and the cookies from the negotiate response
3. `POST` the JSON handshake `{"protocol":"json","version":1}\u001e`
4. `POST` `{"type":1,"target":"Subscribe","arguments":[[topics]]}\u001e`
5. Parse SSE `data:` lines, stripping the BOM and the `\u001e` separator.

Do **not** use `/signalrcore/connect`: the edge returns `401` for that path.
The provider reconnects with exponential backoff and only connects while a
session is live.

## 5. Domain Model

`LiveSession` (`src/domain/live-session.ts`) stores session metadata and
`isLive`. `LiveSnapshot` (`src/domain/live-snapshot.ts`) contains:

- session metadata
- current/total lap and remaining time
- positions (`driverNumber`, `code`, `name`, `team`, `teamColour`, `position`,
  `laps`, `gapToLeader`, `interval`, `lastLap`, `bestLap`, `tyre`, `tyreAge`,
  `inPit`, `retired`)
- latest weather, track status, flags and race control messages

## 6. API Routes

- `GET /api/live`: latest session and `isLive` flag.
- `GET /api/live/stream`: SSE stream with `session`, `snapshot` and `keepalive`
  events.
- `GET /api/seasons/[season]/races/[round]/extras`: lazy OpenF1 extras for a
  race. Completed seasons are cached for a day at the HTTP layer; the provider
  keeps an in-memory cache as well.

The live page opens the stream only when `isLive` is true and reconnects with
backoff. If nothing is live it shows the last known session or a calendar link.

## 7. Replay

Replay is the way to develop and test without a race weekend:

```bash
F1_LIVE_REPLAY_SESSION_FILE=tests/fixtures/f1-live/imola-2024-subscribe.json \
F1_LIVE_REPLAY_FILE=tests/fixtures/f1-live/imola-2024-live.jsonl \
pnpm dev
```

The session file is applied first, so the initial snapshot already contains the
grid and session metadata. The JSONL file is then replayed message by message
(default every 250 ms, configurable with `F1_LIVE_REPLAY_INTERVAL_MS`).

## 8. OpenF1 Extras

For 2023+ races the race page loads extras on demand from
`/api/seasons/[season]/races/[round]/extras`. The provider:

- finds the OpenF1 `Race` session closest to the Jolpica race date
- fetches drivers, stints, pit stops, weather, race control, team radio,
  session result and overtakes
- maps raw OpenF1 shapes to internal types before leaving the provider
- caches the result per season/date

Because OpenF1's free limit is 30 requests/minute, the first load of an uncached
race can take ~10 seconds. The UI shows a loading state; subsequent loads are
served from cache.

## 9. Security and Limitations

- No credentials are sent to the browser; all external calls run server-side.
- No F1 TV token or OpenF1 paid token is required.
- Live data is only available during an active session; otherwise the UI falls
  back to the latest known session and the calendar.
- OpenF1 history starts in 2023; earlier races simply omit the extras section.
