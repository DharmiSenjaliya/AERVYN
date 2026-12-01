# AERVYN: ECHOES OF TIME — Retention, Activity & Cohort Analytics (`v1.1.2`)

## Meaningful Activity Definition (DAU / WAU / MAU)
A player counts toward **DAU** (today UTC), **WAU** (rolling 7 UTC days), or **MAU** (rolling 30 UTC days) **only** if they record at least one meaningful authenticated action: a `GameSession` start/heartbeat OR an authenticated `TelemetryEvent` (`GAME_STARTED`, saves, combat, missions, puzzles, Live Ops claims). Unauthenticated landing-page visits are excluded.

## Real Cohort Retention (`D1`, `D7`, `D30`)
Calculated by `RetentionAnalyticsService::getRetentionAndCohorts()` over real UTC cohorts grouped `Daily`, `Weekly`, or `Monthly` by:
- Registration Date
- First Gameplay Date
- First World Completion Date
- First Live Ops Participation Date

## Zero-Fabrication Policy
If a cohort's age is below the evaluation horizon (e.g., `< 1 day` for D1, `< 7 days` for D7, `< 30 days` for D30) or `eligible === 0`, the API explicitly returns `'Insufficient data'` instead of estimating or synthesizing retention numbers.
