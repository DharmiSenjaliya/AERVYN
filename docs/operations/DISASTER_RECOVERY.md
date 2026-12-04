# AERVYN: ECHOES OF TIME — Disaster Recovery Plan

> **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
> **Release Baseline:** `v1.1.2` + `v1.2.0-framework`  
> **DR Verdict Reference:** `/admin/operations` (`AdminOperationsController`), `/api/health`, `/api/health/live`

---

## 1. Disaster Scenarios & Recovery Matrix

| Incident | Detection | Recovery Path | Data Risk | Priority |
|---|---|---|---|---|
| **DB Outage** | `/api/health` (`NOT_READY`), `database: error` | Restart MySQL/MariaDB service or failover host; validate credentials & socket | High | P0 |
| **DB Corruption** | `POST /api/admin/operations/integrity-audit` checksum/FK alerts | Isolate traffic via Maintenance Mode, restore latest `RESTORE_TESTED` SQL dump to clean schema, smoke test before swap | Critical | P0 |
| **Failed Deployment** | `/api/health` `503` / Vite 404 asset mismatch | Halt rollout, roll back webroot symlink / release artifacts, verify `migrate:status` compatibility | Medium | P0 |
| **Broken Migration** | `php artisan migrate --force` failure mid-rollout | Stop deployment, inspect error log, restore pre-migration DB dump if needed or apply safe additive forward-fix | High | P0 |
| **Server Failure** | External uptime monitor / host unreachable | Provision clean OS host per `PRODUCTION_RECOVERY.md`, restore `.env` secrets, DB dump, & `storage/` vault | High | P0 |
| **Storage Failure** | Missing branding uploads / attachment read error | Restore persistent `backend/storage/app/public/` and `storage/app/private/support_attachments/` from off-host backup | Medium | P1 |
| **API Outage** | `/api/health/live` unreachable or persistent `5xx` | Inspect PHP-FPM / web server workers, clear stale Laravel cache (`optimize:clear`), restart PHP-FPM | High | P0 |
| **Frontend Outage** | Blank SPA or stale chunk 404 | Re-deploy previous known-good `frontend/dist/` bundle or rebuild cleanly (`npm ci && npm run build`) | Low | P1 |
| **Queue Failure** | Elevated `failed_jobs` count in `/admin/operations` | Inspect `php artisan queue:failed`, verify idempotent payload safety, retry targeted jobs cleanly | Medium | P1 |
| **Scheduler Failure** | `/api/health` `checks.scheduler = not_detected` (stale `aervyn_scheduler_heartbeat`) | Verify system cron (`schedule:run`), manually trigger safe `php artisan live-ops:tick` catch-up | Medium | P1 |
| **Save Corruption** | Validation `422` (`SAVE_VALIDATION_REJECTED`) / SHA-256 mismatch | Malformed payload rejected automatically; recover player state from `player_save_snapshots` (`/api/game/slots/{slot}/restore/{snapshotId}`) | High | P0 |
| **Security Incident** | `AdminSecurityController` spikes / compromised creds | Follow 9-step `INCIDENT_RESPONSE.md` containment: preserve logs, isolate, rotate `APP_KEY`/DB/tokens, restore clean build | Critical | P0 |

---

## 2. Dependency-Ordered Recovery Priority

```text
1. Infrastructure / Host & DNS
-> 2. Database Engine (MySQL 8.0+ / MariaDB 10.11+)
-> 3. Persistent Storage (uploads, branding, support attachments)
-> 4. Backend Laravel Application & Sanctum Auth
-> 5. Frontend Vite Production Bundle
-> 6. Player Saves & Snapshot Verification
-> 7. Core Single-Player Gameplay API
-> 8. Admin Console & Live Ops / Social
-> 9. Analytics & Telemetry (non-blocking Tier 2)
```

---

## 3. Concise 13-Step Emergency Recovery Runbook

1. **Detect incident** (`/api/health`, `application_errors`, failed job/scheduler alerts, buyer report).
2. **Classify severity** (`P0`–`P3`) and open an `OperationalIncident` record once DB/admin access is available.
3. **Stop risky changes** (halt active CI deploys; enable Maintenance Mode if writes could corrupt state).
4. **Identify latest verified backup** (`lifecycle_state = RESTORE_TESTED` or `VERIFIED`, never untrusted empty dumps).
5. **Determine recovery point** (latest verified full SQL dump; check `PITR_STATUS` in `RPO_RTO.md`).
6. **Prepare recovery environment** (clean host or isolated schema matching `COMPATIBILITY_MATRIX.md`).
7. **Restore application / database / persistent storage** per `BACKUP_RESTORE_RUNBOOK.md`.
8. **Run health & integrity checks** (`/api/health/live`, `/api/health`, `POST /api/admin/operations/integrity-audit`).
9. **Run functional smoke tests** (auth login, admin access, save read, WebGL `/play` + `/demo`).
10. **Verify player & admin data** (`users`, `player_progress`, `player_save_snapshots`, `game_settings`).
11. **Monitor** (`laravel.log`, `application_errors`, DB latency) for stabilization before clearing Maintenance Mode.
12. **Communicate** transparently via buyer support portal (`SupportTicket`) or Maintenance ETA fields.
13. **Document incident** (`root_cause`, `resolution`, `POST_RELEASE_REVIEW.md`) without wiping audit logs.

---

## 4. Database Migration Safety Audit Summary

All `30` migrations (`0001_01_01_000000` through `2026_12_04_100001`) were audited:
- **Zero destructive `up()` operations:** Every `dropColumn` / `dropIfExists` appears strictly inside `down()`; zero `truncate` or destructive `->change()` alterations appear anywhere.
- **Additive Schema Discipline:** New tables (`player_save_snapshots`, `support_tickets`, `operational_incidents`, etc.) and additive columns use safe defaults or `nullable()` with `Schema::hasColumn()` guards (`expand -> migrate -> backfill -> switch -> cleanup` compatible).
