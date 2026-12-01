# AERVYN: ECHOES OF TIME — Production Capacity Guide (`v1.1.2`)

## Measured vs Estimated Distinction
- **Measured Baseline (`php artisan serve`, no OPcache):** Laravel API execution spans `20.9ms`–`136.1ms` per request (`X-Response-Time-Ms`), with single-process PHP CLI saturated at `~2.7–3.7` RPS (`14.8s` queue delay at `50` simultaneous VUs, `0` errors).
- **Recommended Production Configurations (Estimates — Requires Production Profiling):**
  - **Minimum Small Production Node:** 2 vCPU, 4 GB RAM, SSD MySQL 8.0, Nginx + PHP 8.2-FPM (`pm = dynamic`, `pm.max_children >= 15`), OPcache enabled, Laravel cron scheduler + 1 DB/Redis queue worker.
  - **Recommended Studio Tier:** 4 vCPU, 8 GB RAM, dedicated MySQL 8.0 buffer pool (`innodb_buffer_pool_size` ~50% RAM), Redis 7 for shared `CACHE_STORE` + `QUEUE_CONNECTION` + rate limits, HTTPS TLS termination, and CDN edge caching for immutable `frontend/dist/assets/*` chunks.
- **Scheduler Lock:** Execute `* * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1` on one coordinator node (`withoutOverlapping(5)` enabled cleanly on `live-ops:tick`).
