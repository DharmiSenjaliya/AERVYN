# AERVYN: ECHOES OF TIME — Release Candidate Specification (`1.0.0-rc.2`)

**Product:** AERVYN: ECHOES OF TIME  
**Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
**Release Candidate Version:** `1.0.0-rc.2`  
**Date:** December 1, 2026  
**Single Source of Truth:**
- Backend: `APP_VERSION` in `backend/config/app.php` (`'1.0.0-rc.2'`) & `backend/.env.example`
- Frontend: `APP_VERSION` in `frontend/src/config/appConfig.js` (`'1.0.0-rc.2'`)

---

## 1. Included Core Capabilities & RC2 Stabilization
- **4-World Story Campaign (`world_1`, `world_2`, `world_3`, `world_final`):** The Lost Kingdom, The Broken Present, The Fractured Future (with 3-phase World-Space Chronarch Boss Battle & Hardcore scaling), and The Last Timeline with Dual Endings (`ending_a`, `ending_b`).
- **Chrono Abilities & Camera/Audio Polish (`1.0.0-rc.2`):** Continuous `500ms` cooldown decay & live origin targeting (`ChronoAbilityManager`), world-aware `ThirdPersonCamera` bounds, race-free Web Audio teardown (`AmbientManager`, `MusicManager`, `GameEngine`), and NaN/boundary snap-to-checkpoint safety (`CharacterController`).
- **Cloud Progression, Multi-Slot Saves & Honest Recovery:** Save Slots 1–3 + dedicated New Game+ Slot 4, offline retry queue with `SAVE FAILED — Retrying...` / `SAVE FAILED` status feedback in HUD & Pause Menu, and crash recovery.
- **Side Content & Replayability:** 14 side missions, 22 collectibles, 8 secrets, world completion mastery computation, Boss Trials, Speedrun/Combat Challenges, Cinematic Vault, and New Game+.
- **Player & Social Platform:** Dashboard, profile, achievements, statistics, leaderboards, search, friends, challenges, notifications, privacy settings.
- **B2B Commercial Sales Platform & Admin Suite:** Public showcase landing page, Interactive Buyer Demo Room (`/buyer-demo`), isolated `/demo` sandbox, 10-section Presentation Deck, Printable Brochure, Trailer, White-Label Branding, Product Content CMS, Buyer Lead CRM, and 23-module Admin Panel with Production Operations Monitor (`/api/admin/operations-monitor`) and public readiness check (`/api/health`).

---

## 2. Automated Verification Summary
- **Backend (`php artisan test`):** **`114 passed (1695 assertions)`**, `0` failed, `0` skipped (`13.79s`).
- **Frontend (`npm run build`):** **`0` errors** (`1.10s`, `2958` modules transformed, Vite `v8.3.8`).
- **Database Schema (`php artisan migrate:status`):** **`20/20` migrations `[Ran]`**, `0` orphaned progress/session rows, `0` duplicate save-slot rows.
- **Security Audits:** `composer audit` (`0` advisories); `npm audit --omit=dev` (`1` transitive `cross-spawn <=7.0.6` advisory via `@react-three/drei -> cross-env` / `eslint`, inactive in static browser JS).
- **Live Browser Check:** `/api/health` (`1.0.0-rc.2`), `/product` RC2 display, P0 route guards (`/login` & `/admin/login`), `/demo`, `/buyer-demo`, `/presentation`, registered player `/player/dashboard`, `/launcher`, and `/play` World 1 WebGL `<canvas>` verified in headless Chrome with `0` console errors and `0px` horizontal overflow (`360px`, `1366px`, `1920px`).

---

## 3. Known Issues & Limitations
1. **Hardware GPU / Multi-Browser Matrix:** Headless CLI runs on SwiftShader CPU rasterizer (`2 FPS` software simulation); Firefox, Safari, Edge, and physical mobile devices were not tested directly in this sandbox.
2. **Legacy Pre-Existing ESLint Items:** Older untouched files still carry pre-existing unused `React` imports and React 19 lint warnings; all P0/P1 runtime defects and `Input`/`Select`/`PuzzleMechanism` issues were fixed cleanly.
3. **Transitive npm Advisory:** `cross-spawn` (`7.0.0–7.0.6` via `@react-three/drei` / `eslint`) remains until `npm audit fix` / upstream update; unused at browser runtime.

---

## 4. Target Deployment & Rollback Quick Reference
- **Deploy:** Configure `backend/.env` and `frontend/.env.production`, run `composer install --no-dev --optimize-autoloader`, `php artisan migrate --force` (**never `migrate:fresh`**), `php artisan config:cache && php artisan route:cache`, `npm ci && npm run build`, apply Nginx (`deployment/nginx/aervyn.conf`) + TLS, verify `GET /api/health` (`200 ok`).
- **Rollback:** `php artisan down`, restore previous code release + `composer install --no-dev`, `php artisan optimize:clear && php artisan config:cache && php artisan route:cache`, restore pre-migration `mysqldump` snapshot via `scripts/restore-db.sh` only if schema incompatible, verify `/api/health`, then `php artisan up` (see `DOCUMENTATION/ROLLBACK_GUIDE.md` & `DISASTER_RECOVERY.md`).
