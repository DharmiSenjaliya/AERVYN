# AERVYN: ECHOES OF TIME — Backup Verification & Restore Runbook

> **Scripts:** `scripts/backup-db.sh`, `scripts/backup-db.bat`, `scripts/restore-db.sh`, `scripts/restore-db.bat`

---

## End-to-End Recovery Pipeline

```text
Backup Selection (Verify lifecycle_state = RESTORE_TESTED/VERIFIED & SHA-256)
-> Environment Preparation (OS, PHP 8.2+, Node 20+, MySQL 8.0+ / MariaDB 10.11+, .env secrets)
-> Database Restore (Isolated verification or target schema)
-> Storage Restore (backend/storage/app/public & storage/app/private/support_attachments)
-> Application Deployment (composer install --no-dev, npm ci && npm run build)
-> Migration Verification (php artisan migrate:status matches release)
-> Health & Integrity Check (/api/health/live, /api/health, integrity-audit)
-> Smoke Test (Auth, Admin, Player Saves, /play & /demo WebGL)
-> Recovery Complete (Log drill & incident closure)
```

---

## Step-by-Step Verification & Controlled Restore Procedure

1. **Verify Backup Integrity Before Restore:**
   - Linux: `sha256sum -c database/backups/aervyn_backup_YYYYMMDD_HHMMSS.sql.gz.sha256`
   - Windows: `certutil -hashfile <backup.sql> SHA256` and compare against `<backup.sql>.sha256`.
   - Confirm non-zero file size and confirm the archive is stored outside `public/`.
2. **Isolate Production During Recovery (If Live Host Impacted):**
   - Enable Maintenance Mode via `/admin/operations` or direct artisan/tinker update so active gameplay writes pause cleanly with user-safe ETA notice.
3. **Perform Non-Destructive Verification Restore First (Recommended Drill):**
   - Create an isolated schema (`aervyn_restore_verify`), import SQL dump (`scripts/restore-db.sh` or `.bat`), verify `php artisan migrate:status` shows every expected migration `Ran`, verify key table counts (`users`, `player_progress`, `player_save_snapshots`, `game_settings`), then drop the temporary schema when drill finishes.
4. **Restore Persistent Storage Directories:**
   - Copy backed-up `backend/storage/app/public/` and `backend/storage/app/private/support_attachments/` and run `php artisan storage:link` if missing.
5. **Re-Align Application Code & Caches:**
   - Deploy exact matching Git tag / clean release ZIP version.
   - Run `php artisan optimize:clear && php artisan config:cache && php artisan route:cache`.
6. **Verify Live Readiness & Post-Recovery Functional Checks:**
   - `GET /api/health/live` returns `200` (`LIVE`).
   - `GET /api/health` returns `200` (`readiness_state: READY` or `MAINTENANCE`).
   - Verify Player Login, Launcher slots, Continue Game WebGL `/play`, and Admin `/admin/dashboard` + `/admin/operations`.
   - Record real outcome cleanly in **Admin -> Operations & Support -> Releases & Backups** (`POST /api/admin/operations/backups` -> `verify` as `RESTORE_TESTED`).
