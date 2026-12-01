# AERVYN: ECHOES OF TIME — Regression Test Report

**Release Candidate:** `1.0.0-rc.2`  
**Execution Date:** December 1, 2026

---

## 1. Automated Backend Regression Suite (`php artisan test`)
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
