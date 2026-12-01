# AERVYN: ECHOES OF TIME — Error Trending & Release Version Analytics (`v1.1.2`)

## Structured Error Storage (`application_errors`)
Recorded via `TelemetryService::recordError()` and `POST /api/analytics/error` (`AnalyticsController::recordClientError`), grouping safe diagnostic attributes:
- `error_source` (`frontend`, `backend`, `api`, `save`, `asset`, `auth`)
- `error_type`, `endpoint`, `component`, `status_code`
- Coarse `browser_category` & `platform_category`, `app_version`, `is_resolved`, UTC `occurred_at`.

All `message_summary` strings run through secret/token redaction (`/password|token|secret|bearer/i -> [REDACTED]`) and cap at `240` chars — stack traces are never exposed to players.

## Time-Window Trending & Release Comparison (`ErrorAndReleaseAnalyticsService`)
- Evaluates `Today`, `7 Days`, and `30 Days` error windows (`total_errors`, `unresolved_errors`, `resolved_errors`, `unique_error_types`, `affected_sessions`, `affected_players`).
- Groups telemetry and errors by `app_version` (`1.0.0`, `1.1.0`, `1.1.1`, `1.1.2`) so studio operators can compare save stability, session starts, world completions, and error frequency per release build.
- Admins can mark errors resolved or reopen them via `POST /api/admin/analytics/errors/{id}/resolve`.
