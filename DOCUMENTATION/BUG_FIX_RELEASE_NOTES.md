# AERVYN: ECHOES OF TIME — Bug Fix Release Notes (`1.0.0-rc.2`)

**Release Candidate:** `1.0.0-rc.2` (Stabilization Sprint over `1.0.0-rc.1`)  
**Date:** December 1, 2026

---

## Fixes Shipped in `1.0.0-rc.2`

1. **[P1 / Gameplay] Chrono Ability Cooldowns Permanently Locked & `[0,0,0]` AoE Origin (`ChronoAbilityManager.js`)**
   - Ticked down active cooldowns every `500ms` inside `startPassiveRegen()` with state notifications.
   - Resolved fallback `playerPos` from `GameState.getState().player.position` so keyboard & mobile AoE abilities originate at the character's true live coordinates.

2. **[P1 / World 3 Boss] Chronarch Boss World-Space Coordinate Mismatch & Balance (`ChronarchBoss.jsx`)**
   - Fixed transform bug where `bossGroupRef.current.position` (local `[0, 4.2, 0]` inside `[0, 0, -64]`) was compared directly against world player coordinates, which broke melee hit distance (`dist <= 5.2`), intro cutscene trigger, projectile trajectories/impacts, and ground shockwave damage checks.
   - Added `getWorldPosition()` resolution, expanded horizontal hit reach to `6.5m`, wired `aervyn:ability-time-pulse` impact handling, and added Hardcore (`1.28x` pace / `15 m/s` projectiles) scaling alongside balanced `4.4s` standard vulnerability windows.

3. **[P1 / Audio] World Transition Audio Stacking & Unmount Leak (`AmbientManager.js`, `MusicManager.js`, `GameEngine.jsx`)**
   - Fixed race condition where delayed fade-out `setTimeout` nulled/stopped newly spawned world nodes during rapid transitions.
   - Stopped active music and ambient oscillators when leaving `/play` (`GameEngine` unmount) and reset music to `EXPLORATION` upon Pause Menu exit or Game Over checkpoint restart/exit.

4. **[P1 / Camera] Hardcoded World 1 Camera Bounds (`ThirdPersonCamera.jsx`)**
   - Added world-specific bounds (`world_1`, `world_2`, `world_3`, `world_final`) and elevated floor clearance (`Math.max(0.65, target.y - 0.5)`) so Worlds 2–4 do not trigger premature camera pull-in.

5. **[P1 / Save UX] Pause Menu Misleading Save Confirmation (`PauseMenu.jsx`)**
   - Displayed distinct Error (red), Retrying (amber), and Cloud Saved (green) UI states based on `SaveSystem.saveProgress()` status (`error` / `retrying` / `saved`).

6. **[P2 / Physics & Routing] Void/NaN Boundary Recovery & Auth Loading Screen (`CharacterController.js`, `AppRoutes.jsx`, `GameEngine.jsx`)**
   - Added NaN/out-of-bounds snap-to-checkpoint safeguard in `CharacterController.js`.
   - Restored full `chronoEnergy: 100` on Game Over checkpoint restart (`GameEngine.jsx`).
   - Replaced blank `null` route-guard loading states with `<LoadingScreen fullScreen={true} />` (`AppRoutes.jsx`).

7. **Version Bump (`1.0.0-rc.1` -> `1.0.0-rc.2`)**
   - Synchronized `APP_VERSION` across `backend/config/app.php`, `backend/.env.example`, and `frontend/src/config/appConfig.js`.
