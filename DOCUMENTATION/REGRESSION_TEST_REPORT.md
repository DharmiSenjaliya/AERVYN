# AERVYN: ECHOES OF TIME — Regression Test Report

**Release Candidate:** `1.0.0-rc.1`  
**Execution Date:** December 1, 2026

---

## 1. Automated Backend Regression Suite (`php artisan test`)
- **Command:** `cd E:\AERVYN\backend; php artisan cache:clear; php artisan test`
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
- **Result:** **`114 passed (1675 assertions)`**, `0 failed`, `0 skipped`

---

## 2. Frontend Production Bundle Regression (`npm run build`)
- **Command:** `cd E:\AERVYN\frontend; npm run build`
- **Vite Version:** `v8.3.8` (`2958 modules transformed`)
- **Build Time:** `1.08s`
- **Build Errors:** `0`
- **Entry Bundle Sizes:** `index.html` `3.23 kB`, `index-*.js` `67.54 kB`, `vendor-react` `250.49 kB`, `vendor-three` `922.02 kB`

---

## 3. Live End-to-End Headless Chrome Regression (`1.0.0-rc.1`)
- Verified public routes (`/`, `/product`, `/demo`, `/trailer`, `/presentation`, `/buyer-demo`, `/login`, `/register`, `/admin/login`): **0 console errors**, **0 uncaught exceptions**, **0 broken images**, **0px horizontal overflow**.
- Verified P0 client route guards after fix: unauthenticated `/player/dashboard` redirects to `/login`; unauthenticated and non-admin `/admin/dashboard` redirect to `/admin/login`.
- Verified player registration (`POST /api/auth/register` -> `201`), `/player/dashboard`, `/launcher`, and `/play` launching World 1 WebGL `<canvas>` cleanly with **0 console errors**.
- Verified simulated global error recovery toast (`Connection Issue`, `Retry`, `Launcher`, `Dashboard` buttons).

---

## 4. Non-Destructive Database & Migration Check
- `php artisan migrate:status`: `20/20` migrations `[Ran]`; `40` MySQL tables verified.
- Live orphan & duplicate check via `ReleaseCandidateQATest` & `scratch/db_audit.php`: `0` orphaned `player_progress` rows, `0` orphaned `game_sessions` rows, `0` duplicate `(user_id, world_id, save_slot)` progress rows, `0` duplicate achievements/collectibles/secrets/side missions.
