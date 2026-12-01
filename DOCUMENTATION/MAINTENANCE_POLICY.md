# AERVYN: ECHOES OF TIME — Maintenance & Dependency Policy (`v1.1.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Version:** `1.1.0`

---

## 1. Routine Operational Maintenance
- **Daily:** Automated `mysqldump --single-transaction --quick` backups (`scripts/backup-db.sh` / `.bat`) + daily log rotation verification (`LOG_DAILY_DAYS=14`, `LOG_SECURITY_DAYS=30`).
- **Weekly:** Review Admin Analytics (`/admin/analytics`) for `SAVE_FAILED`, `SAVE_CONFLICT`, `CLIENT_ERROR`, and drop-off spikes; triage open `feedback` and `buyer_inquiries` queues.
- **Monthly / Quarterly:** Run non-destructive restore drill (`DOCUMENTATION/BACKUP_RESTORE_GUIDE.md`) and verify `/api/health` under staging load.

## 2. Dependency Update Discipline
1. Never blindly upgrade major framework versions (`React 19`, `Three.js 0.187`, `Laravel 12`) in routine maintenance.
2. Inspect `npm outdated` and `composer audit` for actual security advisories or confirmed bugs.
3. Update one logical dependency group at a time, rebuild (`npm run build`), execute full `php artisan test`, and verify WebGL gameplay in browser before tagging.
4. Keep `composer.lock` and `package-lock.json` pinned cleanly across environments.
