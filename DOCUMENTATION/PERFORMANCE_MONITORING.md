# AERVYN: ECHOES OF TIME — Performance & Health Monitoring (`v1.1.2`)

## Collected Signals (Evidence-Only)
1. **Per-Request Server Timing (`PerformanceTimingMiddleware`):** Emits `X-Response-Time-Ms` on HTTP responses measuring Laravel controller + database execution time directly.
2. **Safe Public Readiness (`GET /api/health`):** Verifies live MySQL query latency (`database_latency_ms`), `cache` probe status, `storage` permissions, active `queue_driver`, and `maintenance_mode` without leaking secrets or stack traces.
3. **Admin Operations & Analytics Telemetry (`/admin/analytics`, `/admin/activity-logs`):** Surfaces real `SAVE_FAILED`, `SAVE_CONFLICT`, `CLIENT_ERROR`, `AUTH_LOGIN_FAILED`, unresolved application errors, and threshold-triggered alerts (`>= 20` unresolved errors/24h, `>= 5` save failures/24h, `>= 25` auth failures/24h).
4. **Metrics Requiring OS/External Collectors:** Host CPU %, RSS PHP-FPM memory %, and real mobile GPU thermal throttling rely on external server/APM tools when deployed to cloud VMs.
