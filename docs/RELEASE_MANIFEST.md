# AERVYN: ECHOES OF TIME — Release Manifest (`v1.1.2 / v1.2.0-framework`)

- **Product Name:** AERVYN: ECHOES OF TIME  
- **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
- **Official Logo:** `frontend/public/assets/aervyn-logo.png` (`3,003,207` bytes, unmodified)  
- **Core Release Version:** `1.1.2` (`APP_VERSION=1.1.2`)  
- **Expansion Architecture Version:** `1.2.0-framework` (behind disabled feature flags `false`)  
- **Release Audit Date:** December 3, 2026  

## 1. Software Bill of Materials & Runtime Versions
- **Backend:** `Laravel Framework 12.74.0`, `PHP 8.2+` (`8.3.36` tested), `laravel/sanctum ^4.0`.
- **Frontend:** `React ^19.3.1`, `Vite ^8.3.6` (`8.3.8` lock), `three ^0.187.0`, `@react-three/fiber ^9.8.2`, `@react-three/drei ^10.7.9`, `gsap ^3.15.1`, `lucide-react ^1.80.0`, `axios ^1.21.1`, `react-router-dom ^7.18.7`.
- **Database Schema:** `aervyn_db` (`68` InnoDB tables, `27/27 [Ran]` migrations, `76` FKs, `33` unique constraints).

## 2. Implemented & Verified Systems
- 4-World 3D Campaign (`world_1`..`world_final`) with Chronarch 3-Phase Boss + Boss Trials, Temporal Puzzles, Enemy AI, NPCs/Dialogue/Cutscenes, Procedural Web Audio, Dual Endings (`ending_a`, `ending_b`), Collectibles, Secrets, and New Game+ (Slot `4`).
- 4-Slot Cloud Saves + `409` Optimistic Revision Locking (`ProgressionIntegrityService`).
- Player Portal, Asynchronous Social Hub, Live Operations Engine (Daily/Weekly challenges, Seasonal Track, Chrono Token Ledger — zero loot boxes/gambling), 24-section Admin Console, Real-Data Analytics (`/admin/analytics`), Private Buyer Demo Access (`/demo`, `/buyer-demo`), Lead CRM, White-Label Customization, Commercial License Registry, and v1.2 Expansion Architecture (`/player/expansions`, `/admin/expansions`).

## 3. Verified Quality & Security Posture
- **Backend Tests (`php artisan test` on clean schema):** `143 passed (1,765 assertions)` in `12.25s`, `0` failures, `0` skipped.
- **API Routes:** `261` routes under `/api/*`.
- **Frontend Production Build (`npm run build`):** `2,975` modules transformed in `967ms`, `0` errors.
- **Vulnerability Audits:** `composer audit` = `0` advisories; `npm audit --omit=dev` = `0` vulnerabilities.
- **Browser Checks:** Headless Chrome (`8` viewports `360px`–`1920px`) and Microsoft Edge both pass `/demo` WebGL `<canvas>`, `/play` World 1 WebGL `<canvas>`, Mobile HUD, route guards, and `0` console errors; Firefox headless landing render verified.

## 4. Known Limitations & License Status
- **Third-Party Licenses:** Permissive (`MIT`, `ISC`, `BSD-3-Clause`, `Apache-2.0`, `0BSD`) **except `gsap@3.15.1`**, which uses the Webflow/GSAP Standard license (`docs/buyer/THIRD_PARTY_ASSET_LICENSES.md`) requiring buyer legal review.
- **Disclosed Limitations (`DOCUMENTATION/KNOWN_ISSUES.md`):** `932` pre-existing non-blocking ESLint findings in older files; local testing on `10.11.16-MariaDB` & CLI PHP without `opcache`/`gd` (prod targets MySQL 8.0+ / MariaDB 10.11+ & PHP-FPM OPcache); `v1.2` expansion assets remain `in_development` behind off flags; physical mobile thermals/battery, live cloud TLS/SMTP, interactive Firefox GeckoDriver WebGL, and continuous human multi-hour 4-world traversal remain **`NOT TESTED`**.
- **Release Status:** **`READY WITH DOCUMENTED LIMITATIONS`**
