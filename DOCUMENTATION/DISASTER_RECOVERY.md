# AERVYN: ECHOES OF TIME — Disaster Recovery Plan

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Recovery Scenarios & Target Response

| Scenario | Primary Action | Target Verification |
|---|---|---|
| **Accidental Data Loss / Bad Migration** | Enable maintenance mode -> restore latest clean `.sql.gz` snapshot via `scripts/restore-db.sh` | `php artisan migrate:status` + player save verification |
| **Server / VM Hardware Loss** | Provision clean Linux LEMP server -> deploy release -> restore DB snapshot + `uploads/` archive + `.env` | `/api/health` = `200 OK` + full E2E login/save smoke test |
| **Corrupted Application Cache / Config** | Run `php artisan optimize:clear` and rebuild `config:cache` / `route:cache` | Immediate restoration without DB change |
| **Uploaded Media Loss** | Restore `uploads_*.tar.gz` into `backend/public/uploads/` + reapply `0775` permissions | Verify white-label logo & media gallery assets load |

---

## 2. Database Restoration Step-by-Step

### Linux (`scripts/restore-db.sh`)
```bash
cd /var/www/aervyn/backend
php artisan down

cd /var/www/aervyn
bash scripts/restore-db.sh
# Requires explicit confirmation keyword "RESTORE" and path to .sql or .sql.gz dump

cd /var/www/aervyn/backend
php artisan optimize:clear
php artisan config:cache
php artisan route:cache
php artisan up
```

### Windows (`scripts/restore-db.bat`)
Run `scripts\restore-db.bat`, provide the exact `.sql` backup file path, type `RESTORE` when prompted, and execute `php artisan optimize:clear`.

---

## 3. Post-Recovery Verification Protocol

1. Query `GET /api/health` -> confirm HTTP `200`, `database: "ok"`, `cache: "ok"`, `storage: "ok"`.
2. Run `php artisan migrate:status` -> ensure schema matches code revision cleanly.
3. Log into Admin Panel (`/admin/login`) -> inspect `/admin/dashboard` KPI counts and Production Operations Monitor.
4. Log into Player Portal (`/login`) -> open Game Launcher (`/launcher`), verify existing cloud save slots load properly, and confirm public landing page (`/`) displays official `aervyn-logo.png`.

---

## 4. Recommended Recovery Drill Schedule

- Perform a **non-destructive test restore** onto a separate staging/scratch database at least **once per quarter** to confirm backup readability, dump completeness, and team familiarity with `restore-db.sh`.
