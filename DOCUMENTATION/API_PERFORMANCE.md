# AERVYN: ECHOES OF TIME — Laravel API Performance & Caching (`v1.1.2`)

## Cache Strategy & Invalidation Matrix
| Data Domain | Cache Key / TTL | Private Player Data Cached? | Invalidation Trigger |
|---|---|---|---|
| Public Branding | `aervyn_public_branding` (`300s`) | No | `AdminBrandingController::update/upload/reset` |
| Feature Flags | `aervyn_public_features` (`300s`) | No | `AdminBrandingController` / `AdminSettingController` |
| Commercial CMS | `aervyn_public_product_content` (`300s`) | No | `AdminProductContentController::update/reset` |
| Worlds Metadata | `aervyn_worlds_meta` (`300s`) | No | `AdminWorldController::update` |
| Achievements Total | `aervyn_achievements_count` (`300s`) | No | Time-bounded `300s` |
| Global Leaderboard | `aervyn_public_leaderboard_{filter}` (`60s`) | No (`current_user` rank looked up per call) | Time-bounded `60s` |
| Admin Analytics | `aervyn_analytics:v{epoch}:*` (`120s`) | Admin-only | `AnalyticsService::invalidateCache()` & `?refresh=1` |

## Scheduler & Response Timing
- `Schedule::command('live-ops:tick')->everyMinute()->withoutOverlapping(5)` prevents concurrent cron overlaps.
- `PerformanceTimingMiddleware` injects safe `X-Response-Time-Ms` headers for backend latency observability without exposing DB internals.
- Health endpoint (`GET /api/health`) reports safe `database_latency_ms`, `cache`, `storage`, and `queue_driver`.
