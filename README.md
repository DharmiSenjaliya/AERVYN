<div align="center">
  <img src="frontend/public/assets/aervyn-logo.png" alt="AERVYN: ECHOES OF TIME" width="460" />

  # AERVYN: ECHOES OF TIME
  ### Commercial 3D Action-Adventure & Time-Travel Web Game Platform

  **CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.**

  **Verified Release:** `v1.1.2` (Commercial Core) + `v1.2.0-framework` (Modular Expansion Architecture)
</div>

---

## 1. Product Overview

**AERVYN: ECHOES OF TIME** is an original commercial single-player 3D action-adventure, exploration, and puzzle web game powered by **React 19 + Vite 8 + Three.js / React Three Fiber / Drei + GSAP** and a **Laravel 12 + PHP 8.3 + MySQL/MariaDB + Sanctum** backend.

### Included Turnkey Systems
- **4-World Story Campaign & Dual Endings (`/play`):** Playable traversal, melee/temporal abilities, enemy AI, 3-phase boss fight (**THE CHRONARCH**), Boss Trials, side missions, secrets, collectibles, New Game+ (Slot 4), procedural Web Audio synthesis, and Dual Endings (`ending_a`, `ending_b`).
- **Cloud Saves & Recovery:** 4 save slots (`1–3` manual, `4` NG+) backed by optimistic `save_revision` conflict guards (`409`), transactional pre-mutation SHA-256 snapshots (`player_save_snapshots`), and server-authoritative progression integrity (`ProgressionIntegrityService`).
- **Privacy, Consents & User Rights (`/player/privacy`, `/privacy`, `/admin/privacy`):** Unbundled optional consent ledger (`privacy_consents`), granular social/analytics privacy toggles, owner-scoped JSON personal data export (`72h` expiry), password-verified account deletion (`14`-day grace period + anonymization), Monolog log redaction, least-privilege RBAC across admin roles, and `php artisan privacy:cleanup` retention engine.
- **Player Portal & Social Hub (`/player/*`, `/social/*`):** Dashboard, Launcher (`/launcher`), Profile, Statistics & Personal Timeline, Achievements, Leaderboards, Friends, 1v1 Challenges, Notifications, and granular privacy controls.
- **Live Operations (`/player/events`, `/admin/live-ops`):** Daily/Weekly Challenges, Seasonal Progression Track, Chrono Token Vault & Event Shop (atomic balance ledger locks; zero paid loot boxes or randomized gambling), driven by `php artisan live-ops:tick`.
- **24-Section Studio Admin Console & Operations Suite (`/admin/*`):** Player management, world/mission/side-content CMS, Real-Data Analytics (`/admin/analytics`), Buyer Inquiries CRM & Proposals, Private Buyer Demo Links (`/demo`, `/buyer-demo`), Commercial License Governance (`/admin/licensing`), White-Label Branding (`/admin/branding`), Production Operations & DR Console (`/admin/operations` — liveness/readiness health, read-only DB integrity audit, incidents, error resolution, maintenance mode, releases/rollbacks, SHA-256 backup verification logs, buyer environments), Authenticated Support Portal (`/player/support`), and v1.2 Expansion Studio (`/admin/expansions`).
- **v1.2 Expansion Architecture (`v1.2.0-framework`):** Non-destructive modular schema (`content_modules`, `expansion_worlds`, `expansion_missions`, `expansion_entities`, `player_content_entitlements`, `player_expansion_states`), hidden safely behind disabled feature flags (`false`) until future DLC content is authored.

---

## 2. Technology Stack & Requirements

- **Backend:** PHP `8.2+` (`8.3.36` verified), Laravel `12.x` (`12.74.0` verified), Composer `2.x`, Laravel Sanctum `^4.0`, extensions: `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `opcache` (recommended in production PHP-FPM).
- **Database:** MySQL `8.0+` or MariaDB `10.11+` (`10.11.16-MariaDB` verified locally, `82` InnoDB tables, `31` incremental migrations).
- **Frontend:** Node.js `20+` LTS (`v26.13.0` verified), npm (`11.20.0` verified), React `^19.3.1`, Vite `^8.3.6` (`8.3.8` lock), Three.js `^0.187.0`, `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`, `gsap` `^3.15.1`, `axios`, `lucide-react`.

---

## 3. Clean Installation & Environment Setup

Automated installers are included in [`scripts/`](scripts/): `install-linux.sh` and `install-windows.bat`, or run manually:

### Backend (`backend/`)
```powershell
cd backend
composer install --no-dev --optimize-autoloader
copy .env.example .env
php artisan key:generate
# Configure DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD, APP_URL, SANCTUM_STATEFUL_DOMAINS, CORS_ALLOWED_ORIGINS in .env
php artisan migrate --force
php artisan storage:link
php artisan aervyn:create-admin
# Optional local evaluation seeders (do not run destructive resets on production data):
# php artisan db:seed --force
php artisan serve
```

### Frontend (`frontend/`)
```powershell
cd frontend
npm install
copy .env.production.example .env.production
# Set VITE_API_URL in .env.production to your live backend API URL (or /api behind reverse proxy)
npm run build
# Production static bundle outputs to frontend/dist/
```

---

## 4. Testing & Build Verification

```powershell
# Backend automated suite (run ONLY against an isolated test schema, never production aervyn_db)
cd backend
php artisan test
php artisan migrate:status
php artisan route:list --path=api

# Frontend production bundle
cd frontend
npm run build
```

- **Latest Automated Test Run (Clean Isolated Schema, 31/31 Migrations):** **`157 passed (2,270 assertions)`** in `13.59s`, `0` failures, `0` skipped.
- **Frontend Build (`Vite v8.3.8`):** `2,979` modules transformed cleanly, `0` errors.
- **Vulnerability Audits:** `composer audit` = `0` advisories; `npm audit --omit=dev` = `0` vulnerabilities.
- **Disaster Recovery & Privacy Status:** See [`docs/FINAL_DISASTER_RECOVERY_STATUS.md`](docs/FINAL_DISASTER_RECOVERY_STATUS.md) and [`docs/FINAL_PRIVACY_GOVERNANCE_STATUS.md`](docs/FINAL_PRIVACY_GOVERNANCE_STATUS.md) (`READY WITH LIMITATIONS`).

---

## 5. Documentation & Commercial Licensing

- **Master Documentation Index:** [`DOCUMENTATION/README.md`](DOCUMENTATION/README.md) & structured buyer pack [`docs/buyer/`](docs/buyer/).
- **Database, Release Manifest & Final Decisions:** [`docs/DATABASE_SETUP.md`](docs/DATABASE_SETUP.md), [`docs/RELEASE_MANIFEST.md`](docs/RELEASE_MANIFEST.md), [`docs/FINAL_FIX_MATRIX.md`](docs/FINAL_FIX_MATRIX.md), [`docs/FINAL_RELEASE_BLOCKER_REPORT.md`](docs/FINAL_RELEASE_BLOCKER_REPORT.md), and [`docs/FINAL_DELIVERY_READINESS.md`](docs/FINAL_DELIVERY_READINESS.md).
- **Licensing & Third-Party Audit:** See [`docs/buyer/THIRD_PARTY_ASSET_LICENSES.md`](docs/buyer/THIRD_PARTY_ASSET_LICENSES.md) and [`DOCUMENTATION/DEPENDENCY_LICENSE_MANIFEST.md`](DOCUMENTATION/DEPENDENCY_LICENSE_MANIFEST.md). Notice: runtime packages use permissive licenses (`MIT`, `ISC`, `BSD-3-Clause`, `Apache-2.0`, `0BSD`) **except `gsap@3.15.1`**, which uses the Webflow/GSAP Standard "No Charge" license and requires buyer legal review relative to commercialization terms.
- **Commercial Status:** **`READY WITH DOCUMENTED LIMITATIONS`** (see [`DOCUMENTATION/KNOWN_ISSUES.md`](DOCUMENTATION/KNOWN_ISSUES.md)).
