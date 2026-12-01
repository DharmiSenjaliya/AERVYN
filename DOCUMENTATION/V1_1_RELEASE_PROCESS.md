# AERVYN: ECHOES OF TIME — v1.1+ Safe Rollout & Release Process

**Pipeline:** `Development -> Staging -> Production`

---

## Standard Zero-Wipe Deployment Checklist
1. **Database Backup:** Run `mysqldump --single-transaction --quick` (`scripts/backup-db.sh`) before modifying any schema or code.
2. **Optional Maintenance Lock:** Enable maintenance mode via Admin Settings (`POST /api/admin/settings/maintenance` `enabled: true`) when applying schema migrations on high-write environments.
3. **Pull & Build:**
   - Backend: `composer install --no-dev --optimize-autoloader`, `php artisan migrate --force` (**never `migrate:fresh`**), `php artisan config:cache && php artisan route:cache && php artisan view:cache`.
   - Frontend: `npm ci && npm run build` (verify `dist/assets/*.js` targets production API base).
4. **Verify Health & End Maintenance:** Disable maintenance mode (`enabled: false`), confirm `GET /api/health` returns HTTP `200` with `"version": "1.1.0"`, `"maintenance_mode": false`, `"database": "ok"`.
5. **Post-Deploy Smoke Test:** Verify login, `/player/profile`, `/play` WebGL canvas, cloud save persistence, and `/admin/analytics`.
6. **Rollback Trigger:** If any Sev-1 regression surfaces, re-enable maintenance mode, revert release code/cache, restore pre-deploy `mysqldump` snapshot only if schema-incompatible, and verify `/api/health`.
