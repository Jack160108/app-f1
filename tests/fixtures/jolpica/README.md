# Jolpica fixtures

Real responses downloaded from `https://api.jolpi.ca/ergast/f1/` on 2026-12-01,
2026-12-03 and 2026-12-14, with `User-Agent: PITWALL/0.1.0`.

| File                                | Endpoint                                           |
| ----------------------------------- | -------------------------------------------------- |
| `seasons-page-1.json`               | `/seasons/?limit=30&offset=0`                      |
| `seasons-page-2.json`               | `/seasons/?limit=30&offset=30`                     |
| `seasons-page-3.json`               | `/seasons/?limit=30&offset=60`                     |
| `schedule-2023.json`                | `/2023/races/?limit=100`                           |
| `schedule-1950.json`                | `/1950/races/?limit=100`                           |
| `race-results-2023-01.json`         | `/2023/1/results/?limit=100`                       |
| `race-results-1950-01.json`         | `/1950/1/results/?limit=100`                       |
| `race-results-2023-01-page-1.json`  | `/2023/1/results/?limit=10&offset=0`               |
| `race-results-2023-01-page-2.json`  | `/2023/1/results/?limit=10&offset=10`              |
| `qualifying-2023-01.json`           | `/2023/1/qualifying/?limit=100`                    |
| `qualifying-1950-01.json`           | `/1950/1/qualifying/?limit=100`                    |
| `sprint-2023-04.json`               | `/2023/4/sprint/?limit=100`                        |
| `driver-standings-2023.json`        | `/2023/driverstandings/?limit=100`                 |
| `driver-standings-1950.json`        | `/1950/driverstandings/?limit=100`                 |
| `driver-standings-1950-page-1.json` | `/1950/driverstandings/?limit=30&offset=0`         |
| `driver-standings-1950-page-2.json` | `/1950/driverstandings/?limit=30&offset=30`        |
| `driver-standings-1950-page-3.json` | `/1950/driverstandings/?limit=30&offset=60`        |
| `constructor-standings-2023.json`   | `/2023/constructorstandings/?limit=100`            |
| `constructor-standings-1950.json`   | `/1950/constructorstandings/?limit=100`            |
| `laps-2021-12.json`                 | `/2021/12/laps/?limit=100&offset=0`                |
| `laps-1950-01.json`                 | `/1950/1/laps/?limit=100&offset=0`                 |
| `pit-stops-2023-01.json`            | `/2023/1/pitstops/?limit=100&offset=0`             |
| `driver-career-results-kubica.json` | `/drivers/kubica/results/?limit=100&offset=0`      |
| `driver-career-poles-kubica.json`   | `/drivers/kubica/qualifying/1/?limit=100&offset=0` |

The fixtures cover modern and old seasons, paginated and non-paginated data,
missing fastest laps/times, missing qualifying sessions and pre-1958 seasons
without a constructors' championship. The 2021 round 12 lap fixture is the
one-lap Belgian Grand Prix; the 1950 lap response is empty.
