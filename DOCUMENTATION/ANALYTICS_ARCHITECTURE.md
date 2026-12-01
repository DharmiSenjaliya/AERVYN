# AERVYN: ECHOES OF TIME — Analytics Intelligence Architecture (`v1.1.2`)

## Overview
AERVYN `v1.1.2` consolidates all telemetry, cohort retention, campaign progression funnels, Chronarch boss diagnostics, error trending, release comparison, and threshold health alerting into a modular service layer under `backend/app/Services/Analytics/` plus `TelemetryService`.

## Service Topology
- `TelemetryService`: Authoritative non-blocking ingestion (`record()`, `recordError()`, `detectPlatformAndBrowser()`). Tags `app_version`, coarse `platform_category` (`desktop|mobile|tablet`), `browser_category`, UTC `occurred_at`, optional `session_id`, `mission_id`, `event_id`, and allowlisted metadata (`<= 2048` bytes).
- `AnalyticsService`: UTC date-range validation (`today`, `yesterday`, `7d`, `30d`, `90d`, `custom`, `all`), short-TTL (`120s`) cache with explicit `data_freshness` (`live` vs `cached`), configurable threshold alert evaluation, rule-based operational anomaly indicators (`NORMAL|REVIEW|HIGH_RISK`), and sanitized CSV/JSON exports.
- `RetentionAnalyticsService`: Meaningful-activity DAU/WAU/MAU and real `Daily` / `Weekly` / `Monthly` D1/D7/D30 cohort retention (returning `'Insufficient data'` rather than fabricating percentages).
- `GameplayAnalyticsService`: 8-stage Player Progression Funnel, World 1–4 comparison, Mission completion/stall tracking, Puzzle solve rates, Combat totals, **THE CHRONARCH** phase metrics, Achievements rarity, Collectible categories, and Admin-only Secrets discovery.
- `PlayerAnalyticsService`: Personal Player Statistics + Timeline milestones (`getPersonalTimeline`), Campaign Progression distribution, behavior-derived Segmentation, non-judgmental Health Indicators, Inactivity signals, and normalized Engagement Score (`0..100`).
- `LiveOpsAnalyticsService`: Live Ops participation, Seasonal Retention across actual event dates, Chrono Token ledger, and privacy-safe Social aggregates.
- `ErrorAndReleaseAnalyticsService`: Structured `application_errors` aggregation (`Today`, `7 Days`, `30 Days`) and release version comparison (`1.0.0`, `1.1.0`, `1.1.1`, `1.1.2`).

## Failure Resilience
Every `TelemetryService::record()` and `recordError()` call executes inside safe `try/catch (Throwable)` guards; toggling `feature_analytics` to `false` or experiencing telemetry failures never interrupts authentication, cloud saves, gameplay, combat, or Live Ops.
