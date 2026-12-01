# AERVYN: ECHOES OF TIME — Scalability & Growth Architecture (`v1.1.2`)

## Current Stack Posture (`v1.1.2`)
AERVYN currently operates on a clean Laravel 12 + React 19 + MySQL 8.0 stack configured with `CACHE_STORE=database`, `QUEUE_CONNECTION=database`, and `SESSION_DRIVER=database` (`backend/.env`). This requires zero extra infrastructure on single-node deployments while supporting high reliability (`25/25` incremental migrations, Sanctum tokens, indexed tables).

## Horizontal Scaling Bottlenecks & Required Changes
The application should **not** claim seamless horizontal multi-instance scaling until the following local assumptions are switched via environment config:
1. **PHP Runtime:** Single-process `php artisan serve` caps local dev throughput (`~3 RPS`). Production must run **Nginx + PHP-FPM + OPcache**.
2. **Shared Cache / Queues / Scheduler Locks:** Move `CACHE_STORE=redis` and `QUEUE_CONNECTION=redis` (with Redis worker supervisor) when adding >1 backend node so rate limiters, cache invalidations, and `->onOneServer()` scheduler locks coordinate cleanly across instances.
3. **Uploaded Media Storage:** Uploaded white-label logos and media assets (`AdminBrandingController`, `AdminMediaController`) currently store under local `public/uploads/`. Multi-node app servers require S3-compatible shared object storage or mounted NFS/shared volume so uploads remain visible across nodes.
