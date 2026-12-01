# AERVYN: ECHOES OF TIME — Production Database Migration Strategy (`v1.0.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Version:** `1.0.0`  
**Database Engine:** MySQL 8.0+ (`InnoDB`, `utf8mb4_unicode_ci`)  
**Total Migrations:** `20` ordered migrations across `40` database tables (zero destructive `drop`/`truncate` migrations in incremental upgrade path).

---

## 1. Golden Production Rule
> **NEVER run `php artisan migrate:fresh`, `php artisan migrate:refresh`, or `php artisan db:wipe` on production.**  
> Player progression (`player_progress`), accounts (`users`), achievements, social links, and buyer inquiries would be permanently destroyed.

---

## 2. Ordered Safe Deployment Migration Procedure

1. **Create a Pre-Migration Database Backup:**
   ```bash
   mysqldump --defaults-extra-file=/root/.my.cnf --single-transaction --quick aervyn_db | gzip > /var/backups/aervyn/pre_deploy_$(date +%Y%m%d_%H%M%S).sql.gz
   ```
   Confirm non-empty archive before touching schema (`gzip -t` and non-zero size check).
2. **Enter Maintenance Window (when modifying tables used in active writes):**
   ```bash
   cd /var/www/aervyn/backend
   php artisan down --render="errors::503" --retry=60
   ```
3. **Preview Pending Migrations First:**
   ```bash
   php artisan migrate:status
   php artisan migrate --pretend --force
   ```
   Inspect output SQL to verify additive `ALTER TABLE` / `CREATE TABLE` behavior with no unexpected table/column drops.
4. **Apply Safe Incremental Migrations:**
   ```bash
   php artisan migrate --force
   ```
5. **Verify Schema & Refresh Production Caches:**
   ```bash
   php artisan migrate:status
   php artisan optimize:clear
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
6. **Exit Maintenance & Execute Health Smoke Check:**
   ```bash
   php artisan up
   curl -sf https://your-production-domain.com/api/health
   ```
   Confirm HTTP `200`, `"status": "ok"`, `"version": "1.0.0"`, and `"database": "ok"`.

---

## 3. Destructive Migration Audit & Rollback Guidance
- All **20 applied migrations** in `backend/database/migrations/` (from `0001_01_01_000000_create_users_table` through `2026_12_01_000001_add_package_and_requirements_to_buyer_inquiries`) were audited (`php artisan migrate:status` -> `20/20 [Ran]`).
- None silently drop player progress or user data during forward migration.
- **Rollback Policy:** Prefer forward hotfix migrations whenever possible. Run `php artisan migrate:rollback --step=1` only if an unmerged release added columns cleanly without destroying existing records; if table data must revert completely, enter `php artisan down` and restore the Step 1 `mysqldump` snapshot into MySQL (see `DOCUMENTATION/BACKUP_RESTORE_GUIDE.md` & `DISASTER_RECOVERY.md`).
