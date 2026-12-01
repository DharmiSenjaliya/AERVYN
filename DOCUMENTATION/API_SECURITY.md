# AERVYN: ECHOES OF TIME — API Validation, Rate Limiting & Response Security (`v1.1.2`)

## Rate Limiters (`AppServiceProvider` & Routes)
- `auth` (`10/min` per IP): Login, registration, player feedback submission, buyer inquiry intake, buyer token validation, analytics exports, and Live Ops claims/purchases.
- `api` (`120/min` per user ID or IP): General telemetry ingestion (`POST /api/analytics/event`, `POST /api/analytics/error`) and Live Ops verified actions.

## Input Validation & Mass Assignment Safety
- Controllers validate explicit request fields via `$request->validate(...)` and pass validated subsets rather than `$request->all()` (`0` occurrences found across `app/Http/Controllers/*.php`).
- Raw SQL queries rely strictly on Eloquent/query builder parameter bindings cleanly (single `orderByRaw('COALESCE(best_time_seconds, 999999) ASC')` fixed constant sort without user input).

## Safe API Error & Response Rules
- Configured JSON renderers in `backend/bootstrap/app.php` map unauthenticated (`401`), unauthorized (`403`), validation (`422`), not found (`404`), throttled (`429`), and server exceptions (`500`) to generic JSON without exposing SQL or stack traces when `APP_DEBUG=false`.
- `User::$hidden` strips `password` and `remember_token` globally.
