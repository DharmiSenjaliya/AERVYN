# AERVYN: ECHOES OF TIME — Hotfix Process

> **Trigger:** Production `P0`/`P1` regression or high-severity security defect requiring out-of-band remediation between scheduled releases.

---

## 1. Step-by-Step Hotfix Execution

1. **Branch from Active Production Tag:**
   - Isolate changes strictly to the verified root cause (`git checkout -b hotfix/v1.1.x`). Do **not** mix unrelated features or refactoring into a hotfix.
2. **Minimum Viable Patch:**
   - Write the surgical fix in backend (`backend/app/...`) or frontend (`frontend/src/...`).
   - Add a dedicated PHPUnit regression test in `backend/tests/Feature/` proving both the failure condition and the fix.
3. **Verification:**
   - Run full `php artisan test` against an isolated verification DB.
   - If frontend code changed, run `npm run build` (`vite build`) and verify zero console/runtime errors in headless or real browser smoke check.
4. **Release Registry & Versioning:**
   - Bump `PATCH` or `HOTFIX` version identifier (`e.g., 1.1.3-hotfix.1`) consistently in `backend/config/app.php` / release manifest and register a `SoftwareRelease` record (`release_type = HOTFIX`) in `/admin/operations` with explicit `rollback_notes`.
5. **Controlled Deployment:**
   - Take an immediate pre-hotfix database backup (`scripts/backup-db.sh` or `.bat`).
   - Enable Maintenance Mode if schema migrations execute (`php artisan migrate --force`).
   - Deploy files, clear Laravel config/route/view caches, verify `/api/health`, disable Maintenance Mode, and mark linked incident/ticket `RESOLVED`.
