# AERVYN: ECHOES OF TIME — Release Rollback Guide

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Rollback Decision Criteria

Trigger an immediate release rollback if any of the following occur post-deployment:
- `GET /api/health` reports `503` or `database: "error"` / `storage: "error"`
- Spike in `500` responses or unhandled exceptions in `backend/storage/logs/laravel-*.log`
- Authentication, cloud save persistence (`POST /api/game/save`), or `/demo` evaluation fails
- Frontend bundle fails to load static assets or throws uncaught WebGL initialization errors

---

## 2. Pre-Release Snapshot Discipline

Before deploying a new tag or artifact bundle:
1. Archive the previous compiled `frontend/dist/` directory (e.g., `/var/www/aervyn/releases/dist-<prev>`).
2. Tag or archive the previous `backend/` application revision (`git tag` or tarball).
3. Run a full database backup (`BACKUP_PROCEDURES.md`) **before** running `php artisan migrate --force`.

---

## 3. Application Rollback Procedure (Without Touching Database Data)

If the release did **not** apply incompatible schema changes:

```bash
cd /var/www/aervyn/backend
php artisan down --retry=60

# 1. Switch symlink or restore previous backend & frontend/dist code release
# (example using release directories or git checkout <previous-tag>)

# 2. Restore vendor dependencies matching previous composer.lock
composer install --no-dev --optimize-autoloader --no-interaction

# 3. Clear stale caches and re-warm configuration/route caches
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan view:cache

# 4. Restart PHP-FPM / Nginx and queue workers
sudo systemctl reload php8.2-fpm nginx
php artisan up
```

---

## 4. Database Rollback Procedure (If Migration Caused Incompatibility)

1. Put the backend into maintenance mode: `php artisan down`.
2. **Do NOT run `migrate:fresh`.** Either:
   - If zero production rows exist in newly created tables/columns: `php artisan migrate:rollback --step=1 --force`.
   - Otherwise, restore the exact pre-deployment MySQL backup created prior to release (`scripts/restore-db.sh` or `scripts/restore-db.bat` — see `DISASTER_RECOVERY.md`).
3. Verify `GET /api/health` returns `200 OK`, confirm `/admin/dashboard` Operations Monitor is clean, and inspect `storage/logs/` before bringing the application out of maintenance mode (`php artisan up`).
