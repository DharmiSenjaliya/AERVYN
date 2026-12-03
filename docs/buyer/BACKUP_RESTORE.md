# AERVYN: ECHOES OF TIME — Backup & Disaster Recovery Guide

**Important Notice:** Automated offsite backups are NOT pre-enabled automatically; the acquiring operator must schedule backup scripts on the host infrastructure.

## 1. Critical Assets to Back Up
1. `aervyn_db` MySQL/MariaDB database (`scripts/backup-db.sh` / `scripts/backup-db.bat`).
2. `backend/public/uploads/` (white-label logos, favicons, world thumbnails, media assets) & `backend/storage/app/public/`.
3. Securely stored copies of production `backend/.env` & `frontend/.env.production` (in an encrypted secret vault — never inside Git or public archives).

## 2. Recommended Cadence & Verification
- **Frequency:** Daily automated DB + uploads snapshot (`30`-day encrypted offsite retention), plus mandatory manual backup prior to every migration or code deployment.
- **Restore Process (`scripts/restore-db.sh` / `.bat`):** Stop queue workers / enable Maintenance Mode -> import clean dump into target DB -> run `php artisan migrate:status` -> verify `GET /api/health` -> disable Maintenance Mode.
- **Drill:** Test restore quarterly into an isolated non-production schema.
