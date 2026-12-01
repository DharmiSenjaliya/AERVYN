# AERVYN: ECHOES OF TIME — Analytics REST API Reference (`v1.1.2`)

## Public / Gameplay Ingestion (`throttle:api`)
- `POST /api/analytics/event`: Validates allowlisted `event_name`, optional `world_id` (`world_1|world_2|world_3|world_final`), `mission_id`, `session_id`, `event_id`, `save_slot`, and `metadata` (`<= 16` items, `<= 4096` bytes JSON). Returns `202 Accepted`.
- `POST /api/analytics/error`: Records sanitized frontend/runtime error summary into `application_errors` (`error_type`, `component`, `endpoint`, `status_code`, `message_summary`, `session_id`). Returns `202 Accepted`.

## Player Personal Analytics (`auth:sanctum` + `maintenance`)
- `GET /api/player/statistics`: Personal playtime, sessions, completed worlds, collectibles, secrets count, achievements unlocked, Live Ops participations/challenges, ending selection, world breakdowns, and `timeline`.
- `GET /api/player/progression`: Player level, XP, and save-slot progression summary.
- `GET /api/player/activity`: Personal milestone timeline and last 15 gameplay sessions.
- `GET /api/player/collectibles`: Player's discovered collectibles list.
- `GET /api/player/events`: Player's Live Ops event participation metrics.

## Admin Product Intelligence (`auth:sanctum` + `AdminMiddleware`)
- `GET /api/admin/analytics?range=today|yesterday|7d|30d|90d|custom|all&start_date=...&end_date=...&refresh=0|1`: Cached (`120s`) overview summary, `data_freshness` (`live|cached`), `cached_at_utc`, DAU/WAU/MAU, world popularity, endings, save health, commercial stats, and alerts.
- `GET /api/admin/analytics/section/{section}`: Lazy-loads `retention`, `funnel`, `gameplay`, `players`, `liveops`, `errors`, `releases`, or `alerts`.
- `GET /api/admin/analytics/export?format=csv|json&type=events|live_ops|errors|segments&range=...` (`throttle:auth`): Exports up to `1000` sanitized rows.
- `POST /api/admin/analytics/errors/{id}/resolve`: Toggles resolved state of an `ApplicationError`.
- `POST /api/admin/analytics/alerts/{id}/acknowledge`: Acknowledges a triggered `AnalyticsAlert`.
