# AERVYN: ECHOES OF TIME — Monitoring & Incident Response Runbook

**Applies To:** Production Site Reliability, Backend Engineers, Studio Administrators

---

## 1. Monitoring Telemetry & Logs
- **Readiness Endpoint:** Monitor `GET /api/health` (`200 OK` = `database`, `cache`, `storage` healthy; `503 degraded` or `maintenance`). Never expose `.env` or paths on health failures.
- **Logs:** Inspect `backend/storage/logs/laravel*.log` (daily rotation, `14`-day default via `.env.example`) and security logs (`30` days).
- **In-App Observability:** Review `application_errors`, `analytics_alerts` (`/admin/analytics`), and `admin_activity_logs` (`/admin/activity-logs`).

---

## 2. Severity Response Tiers & Procedure

1. **Critical (`P0`):** Full outage, suspected breach, DB corruption, save-write failure. Enable Maintenance Mode (`POST /api/admin/settings/maintenance` or `php artisan down`), capture DB backup before touching schema, contain compromised tokens (`personal_access_tokens` revocation), restore verified snapshot/code release.
2. **High (`P1`):** Auth outage, Admin RBAC defect, Live Ops currency desync. Inspect `laravel.log`, disable broken expansion/feature flags via `/admin/branding`, patch + run full `php artisan test` on staging before deploy.
3. **Medium (`P2`) / Low (`P3`):** Client UI errors (`ApplicationError` logs), minor responsive overflow, backup script warnings. Record ticket, verify backup restoration integrity cleanly, ship in next patch window.

---

## 3. Specific Incident Triage Paths
- **API 5xx Errors:** Check `backend/storage/logs/laravel.log`, verify MySQL/MariaDB availability & `storage/` write permissions (`chmod -R 775 storage bootstrap/cache` on Linux), clear stale route/config cache (`php artisan optimize:clear`).
- **Auth / 401 Floods:** Verify `APP_URL`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`, system clock sync (for token TTL), and `throttle:auth` limits (`10/min`).
- **Backup Failures:** Run `scripts/backup-db.sh` (or `.bat`) manually, confirm non-zero SQL output, and test restore on a disposable staging schema — **never test destructive restores directly on production `aervyn_db`**.
- **Safe Rollback:** Toggle affected feature flag to `false` -> switch static `frontend/dist` artifact -> revert backend release directory -> use `/admin/expansions` version rollback for content modules -> restore DB dump only if schema corruption occurred.
