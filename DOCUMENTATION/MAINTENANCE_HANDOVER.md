# AERVYN: ECHOES OF TIME — Long-Term Maintenance, Operations & Troubleshooting Handover

**Product Version:** `1.1.2` Core + `1.2.0-framework`  
**Audit Date:** December 2, 2026  

---

## 1. Verified Core Stack & Dependency Maintenance Matrix

| Component | Verified Version | Upgrade Risk | Required Testing Before Upgrade |
|---|---|---|---|
| **PHP / Laravel** | `PHP 8.3.36` / `Laravel v12.74.0` (`^12.0`) | Low–Moderate (minor); High (major PHP/Laravel) | `composer install --no-dev`, `php artisan migrate:status`, full `php artisan test` (`142` tests) |
| **Sanctum** | `laravel/sanctum ^4.0` | Low–Moderate | Token issuance, logout revocation, expiry (`1440` min), `/api/user` & `/api/admin/*` |
| **Database Engine** | `MySQL 8.0+` or `MariaDB 10.11+` (tested on `10.11.16-MariaDB`) | Low (minor patch) | Incremental backup -> restore drill -> schema integrity check (`68` tables) |
| **React / Router** | `react ^19.3.1`, `react-dom ^19.3.1`, `react-router-dom ^7.18.7` | Moderate | `npm run build`, Auth/Admin route guards, Portal & Dashboard rendering |
| **Three.js / R3F / Drei** | `three ^0.187.0`, `@react-three/fiber ^9.8.2`, `@react-three/drei ^10.7.9` | **High** (WebGL/shader breaking changes) | Render `/demo`, Worlds 1–4, Chronarch Boss, Mobile Controls, & Scene GPU disposal |
| **GSAP / Vite** | `gsap ^3.15.1`, `vite ^8.3.6` (`v8.3.8` lock) | Low–Moderate | Check GSAP Standard license terms + animations + clean `npm run build` |

---

## 2. Scheduled Maintenance Cadence

- **Routine (Daily / Weekly):** Inspect `backend/storage/logs/laravel*.log` & `ApplicationError` dashboard (`/admin/analytics`), verify daily automated DB backups (`scripts/backup-db.sh` / `.bat`), verify `* * * * * php artisan live-ops:tick` cron execution, and verify `/api/health` returns `200` (`database: ok`, `cache: ok`, `storage: ok`).
- **Monthly:** Run `composer audit` & `npm audit`, review `AdminActivityLog` & player feedback tickets (`/admin/feedback`), prune resolved errors cleanly, inspect DB growth (`game_sessions`, `telemetry_events`).
- **Quarterly:** Execute full regression (`php artisan test` + `npm run build`), run isolated clean-schema backup restore drill (`scripts/restore-db.sh`), review `DEPENDENCY_LICENSE_MANIFEST.md`, and audit production server TLS/firewall configurations.

---

## 3. Release Governance, Semantic Versioning & Rollback

- **Semantic Versioning:** `MAJOR.MINOR.PATCH` (`1.0.0` initial commercial, `1.1.x` post-release/Live Ops/Analytics/QA/Handover, `1.2.x` content expansion rollout).
- **Release Pipeline:** `Development -> Internal QA -> Staging (Backup Confirmed) -> Release Candidate -> Full Regression -> Production -> Monitoring`.
- **Safe Rollback Architecture:**
  - **UI / Config Issues:** Toggle feature flags (`maintenance_mode`, `expansion_enabled`, etc.) in `/admin/branding` or `/admin/expansions` **first** without touching DB schema.
  - **Frontend Bundle:** Re-point Nginx root symlink / static `dist/` folder to the previous verified artifact.
  - **Backend Code / Content Modules:** Revert code release tag and use `/admin/expansions` version rollback (`POST /modules/{id}/rollback/{versionId}`), never blind DB resets (`NEVER run migrate:fresh`).
  - **Schema Failures:** Restore from verified pre-release MySQL dump; do not rely solely on `migrate:rollback` once live data writes occur.

---

## 4. Incident Severity & Practical Troubleshooting Playbook

| Symptom | First Diagnostics to Inspect (Safe Read-Only Commands / Files) |
|---|---|
| **Login / Auth Breaks** | Inspect `backend/.env` (`APP_URL`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`), `AuthController.php`, browser cookies/localStorage `aervyn_token`, and `throttle:auth` (`10/min`). |
| **API Returns 500 / Fails** | Check `GET /api/health`, inspect `backend/storage/logs/laravel.log`, verify `bootstrap/cache/` & `storage/` permissions (`php artisan optimize:clear`). |
| **Database Connection / Slowdown** | Verify MySQL/MariaDB service (`127.0.0.1:3306`), credentials in `.env`, slow query logs, and confirm `php artisan migrate:status` (`27/27 [Ran]`). |
| **Game / 3D Assets Fail to Load** | Check Network tab for `/assets/aervyn-logo.png` and lazy `dist/assets/*.js` chunks; confirm Vite `VITE_API_URL` matches backend origin; verify WebGL fallback triggers in `ScenePerformanceHelper.jsx`. |
| **Three.js FPS Drops** | Inspect `GraphicsQualityManager` tier (`low`/`medium`/`high`), `pixelRatio`/`dpr`, shadows enabled in `*Scene.jsx`, and verify `SceneLifecycleController` unmount disposal runs between world switches. |
| **Cloud Save / Progress Conflicts** | Inspect `player_progress` (`save_slot` `1..4`, `save_revision`), `GameController.php`, `ProgressionIntegrityService.php`, and HTTP `409` conflict logs in `SaveSystem.js`. |
| **Admin Portal Blocked (`403` / `401`)** | Verify user `role` (`super_admin`/`admin`/`game_manager`), `is_active = 1` in `users` table, `EnsureAdmin` middleware, and `/admin/login`. |
| **Live Ops Events Stuck** | Inspect scheduler cron (`php artisan schedule:list` -> `live-ops:tick`), UTC `starts_at`/`ends_at` timestamps, and run `POST /api/admin/live-ops/scheduler/tick`. |
| **Deployment Failures** | Check Nginx error logs, PHP-FPM service status + `Zend OPcache`, `composer install --no-dev` integrity, and `php artisan config:cache`. |

---

## 5. Commercial Support & Maintenance Boundaries

- **Included in Standard Commercial Handover:** Source archive (`backend/` + `frontend/`), all migrations/seeders, installation/deployment/backup scripts, technical & QA documentation, official AERVYN asset/dependency manifests, buyer acceptance guidelines, and editable contract templates (`DOCUMENTATION/contracts/`).
- **Excluded / Optional Engagement Items:** Ongoing 24/7 SRE hosting ops, custom 3D modeling/audio production for v1.2 DLC, custom gameplay feature engineering, multi-platform console porting, and legal counsel sign-off on commercial agreements.
