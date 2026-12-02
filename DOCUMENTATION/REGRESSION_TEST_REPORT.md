# AERVYN: ECHOES OF TIME — Regression Test Report

**Latest Release Audited:** `1.1.2` (Commercial QA & Buyer Acceptance)  
**Latest Execution Date:** December 2, 2026

---

## Latest Verification Run (`v1.1.2` — Post-Fix BUG-23 / BUG-24 / BUG-25)
- **Automated Backend Suite (`php artisan test` against clean schema `aervyn_qa33_verify`):**
  - **`138 passed` (`2,181 assertions`)**, `0` failures, `0` skipped (`12.51s`), covering all Unit and Feature suites (`AdminApiTest`, `AdvancedLiveOpsTest`, `AnalyticsIntelligenceTest`, `BrandingAndFeatureFlagsTest`, `BuyerDemoAccessTest`, `BuyerInquiryTest`, `CombatAndAbilitiesTest`, `CommercialLicensingTest`, `GameApiTest`, `GameLauncherAndSaveSlotsTest`, `LiveOpsTest`, `PlayerPortalApiTest`, `PostReleaseV11Test`, `ProductionInfrastructureTest`, `ReleaseCandidateQATest`, `SideContentAndReplayabilityTest`, `SocialApiTest`, `StoryAndDialogueTest`, `UserJourneyE2ETest`).
- **Frontend Production Build (`npm run build`, `Vite v8.3.8`):**
  - **`2,971` modules transformed in `1.10s`**, `0` errors (`MobileControls-CdrCPQff.js 15.57 kB`, `FracturedFuture-XmqCWrIz.js 44.48 kB`).
- **Non-Destructive Database & Migration Check:**
  - `php artisan migrate:status`: **`26/26 [Ran]`** cleanly.
  - `audit_backend_db.php` on `aervyn_db`: `60` tables, `0` tables without PK, `58` FKs, `26` uniques, `0` orphan `player_progress`/`game_sessions` rows, `0` duplicate progress/achievement/collectible rows.
- **Live Multi-Browser & API Regression (`qa33_full_probe.mjs` + `qa33_ui_flow_probe.mjs`):**
  - **API & Anti-Cheat (`24/24` checks):** Auth validation (`422`), RBAC (`401`/`403`), anti-cheat `xp`/`level` & early ending blocks (`422`), stale save revision `409`, repeat world XP `500 -> 0`, concurrent Token Vault lock (`422/422`), license CSV escaping (`'=CMD`), XSS white-label reject (`422`), white-label reset, buyer demo create (`201`) -> validate (`200`) -> revoke (`403`), `404` redaction.
  - **Headless Chrome (`360x800`..`1920x1080`):** `0px` horizontal overflow across `8` viewports, `/demo` & `/play` active WebGL `<canvas>`, Mobile HUD (`ATK`/`DEF`/`DASH`/`PULSE`), `0` console errors, route guards (`/login`, `/admin/login`).
  - **Headless Microsoft Edge (`390x844` / `1366x768`):** `/demo` WebGL `<canvas>` active, `/play` MainMenuScene (`8` buttons rendered), `0px` mobile overflow, `0` console errors (post-click `/play` `<canvas>` timed out within single-pass wait).
  - **Headless Firefox:** Landing page headless capture (`268,385` bytes).

---

## Archive (`1.0.0-rc.2` — December 1, 2026)

### 1. Automated Backend Regression Suite (`php artisan test`)
- **Command:** `Set-Location E:\AERVYN\backend; php artisan optimize:clear; php artisan test`
- **Test Suites Executed:**
  - `Tests\Unit\ExampleTest` (1)
  - `Tests\Feature\AdminApiTest` (12)
  - `Tests\Feature\BrandingAndFeatureFlagsTest` (5)
  - `Tests\Feature\BuyerDemoAccessTest` (9)
  - `Tests\Feature\BuyerInquiryTest` (8)
  - `Tests\Feature\CombatAndAbilitiesTest` (5)
  - `Tests\Feature\ExampleTest` (1)
  - `Tests\Feature\GameApiTest` (9 — updated with clean pre-test resets for persistent seed tests)
  - `Tests\Feature\GameLauncherAndSaveSlotsTest` (6)
  - `Tests\Feature\PlayerPortalApiTest` (9)
  - `Tests\Feature\ProductionInfrastructureTest` (7)
  - `Tests\Feature\ReleaseCandidateQATest` (6 — inactive admin/banned checks, strict IDOR isolation, anti-XP-farm world completion, Ending A + B preservation, NG+ Slot 4 persistence, invalid payload/buyer isolation, DB integrity)
  - `Tests\Feature\SideContentAndReplayabilityTest` (9)
  - `Tests\Feature\SocialApiTest` (15)
  - `Tests\Feature\StoryAndDialogueTest` (9)
  - `Tests\Feature\UserJourneyE2ETest` (4)
- **Result:** **`114 passed (1695 assertions)`**, `0 failed`, `0 skipped` (`13.79s`)

---

## 2. Frontend Production Bundle Regression (`npm run build`)
- **Command:** `Set-Location E:\AERVYN\frontend; npm run build`
- **Vite Version:** `v8.3.8` (`2958 modules transformed`)
- **Build Time:** `1.10s`
- **Build Errors:** `0`
- **Entry Bundle Sizes:** `index.html` `3.23 kB`, `index-*.js` `67.65 kB`, `vendor-react` `250.49 kB`, `vendor-three` `922.02 kB`

---

## 3. Live End-to-End Headless Chrome Regression (`1.0.0-rc.2`)
- Verified `GET /api/health` (`200 ok`, `"version": "1.0.0-rc.2"`, `database: ok`, `cache: ok`, `storage: ok`).
- Verified `/product` displays `1.0.0-rc.2`, landing page `/` has `0px` horizontal overflow (`1366x768`, `1920x1080`, `360x800`), and `/demo`, `/buyer-demo`, `/presentation` render with `0` console errors & `0px` overflow.
- Verified P0 client route guards on fresh Chromium profile: unauthenticated `/player/dashboard` redirects to `/login`; unauthenticated and non-admin `/admin/dashboard` redirect to `/admin/login`.
- Verified player registration (`POST /api/auth/register`), `/player/dashboard`, `/launcher`, and `/play` launching World 1 WebGL `<canvas>` cleanly with **`0` console errors** and **`0px` overflow**.

---

## 4. Non-Destructive Database & Migration Check
- `php artisan migrate:status`: `20/20` migrations `[Ran]`; `40` MySQL tables verified.
- Live orphan & duplicate check via `ReleaseCandidateQATest` & `scratch/db_audit.php`: `0` orphaned `player_progress` rows, `0` orphaned `game_sessions` rows, `0` duplicate `(user_id, world_id, save_slot)` progress rows, `0` duplicate achievements/collectibles/secrets/side missions.
