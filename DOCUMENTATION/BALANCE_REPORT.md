# AERVYN: ECHOES OF TIME — Game Balance & Combat Tuning Report (`1.0.0-rc.2`)

**Release Candidate:** `1.0.0-rc.2`  
**Audit Date:** December 1, 2026  
**Scope:** Combat pacing, enemy curves, Chrono Ability cooldowns & targeting, Chronarch Boss encounter scaling, XP/Progression curves, and save/slot integrity.

---

## 1. Gameplay & Combat Balance Improvements (`1.0.0-rc.2`)

### 1.1 Chrono Ability Cooldown & AoE Origin Fix (`ChronoAbilityManager.js`)
- **Issue Identified:** `ChronoAbilityManager.updateCooldowns(deltaSeconds)` was never invoked from any active game tick loop. Once triggered, `time_pulse`, `temporal_slow`, `chrono_dash`, `time_freeze`, or `temporal_reveal` stayed locked on non-zero cooldown permanently. In addition, calls omitting `playerPos` defaulted AoE origin to world center `[0, 0, 0]`.
- **Balance & Engineering Fix:**
  - Decrement all active ability cooldowns deterministically inside the existing `500ms` passive regen loop (`startPassiveRegen()`) and notify HUD/control listeners immediately on change.
  - Fallback `playerPos` to `GameState.getState().player.position` so all input handlers (`DesktopControls`, `MobileControls`) emit AoE pulses cleanly around the player's live world position.
- **Verified Cooldown & Cost Curve (`CHRONO_ABILITIES`):**
  - `time_pulse`: Cost `25`, Cooldown `6.0s`, Radius `7.5m`, Base Damage `28`.
  - `temporal_slow`: Cost `30`, Cooldown `10.0s`, Duration `4.5s`.
  - `chrono_dash`: Cost `15`, Cooldown `2.5s`.
  - `time_freeze`: Cost `45`, Cooldown `14.0s`, Duration `3.0s`.
  - `temporal_reveal`: Cost `20`, Cooldown `8.0s`, Duration `7.0s`.
  - Passive Chrono Energy regen: `+2` energy every `500ms` (`4/s`) during active play, ensuring smooth ability availability without unlimited spam.

### 1.2 Chronarch Boss World-Space Combat & Difficulty Scaling (`ChronarchBoss.jsx`)
- **Critical Encounter Fix:** `ChronarchBoss` renders its animated group `<group ref={bossGroupRef} position={[0, 4.2, 0]}>` inside an arena wrapper `<group position={[0, 0, -64]}>`. Prior checks read `bossGroupRef.current.position` (local `[0, 4.2, 0]`) instead of world space `[0, 4.2, -64]`, breaking melee proximity (`dist <= 5.2m`), intro trigger (`18m`), projectile trajectory/collision, and shockwave ring collision.
- **Tuning Applied:**
  - Resolved true world coordinates via `bossGroupRef.current.getWorldPosition(bossWorldPosRef.current)` across attack checks, intro trigger, projectile aim/impact, and shockwave hit detection.
  - Adjusted horizontal melee hit envelope to `6.5m` (accounting for boss hover elevation at `y=4.2`).
  - Integrated `aervyn:ability-time-pulse` susceptibility (`28` damage when vulnerable, `10` chip damage when shielded).
  - Rebalanced phase pacing:
    - **Standard Difficulty (`paceMult = 1.0`):** `4.2s` telegraph warning -> `5.6s` strike cycle -> `4.4s` core vulnerability window, projectile speed `12.0 m/s`, projectile damage `12`, shockwave damage `16`.
    - **Hardcore Difficulty (`bossDifficulty === 'hardcore'`, `paceMult = 1.28`):** `~3.28s` telegraph -> `~4.38s` strike cycle -> `3.8s` vulnerability window, projectile speed `15.0 m/s`, projectile damage `16`, shockwave damage `21`.

### 1.3 Enemy Archetype Curve (`EnemyDefinitions.js`)
Verified progressive scaling across Worlds 1–4:
- **Temporal Guardian / Ruined Sentinel (Early/Mid):** `75–100` HP, `12–15` DMG, `2.6–2.8` speed.
- **Time-Warped Drone / Anomaly Entity (Mid/Future):** `65–110` HP, `12–18` DMG, `3.0–4.2` speed.
- **Chrono Hunter / Future Warden / Primordial Sentinel (Endgame):** `125–200` HP, `22–32` DMG, `2.4–4.5` speed.

### 1.4 Movement, Dodge & Boundary Recovery (`CharacterController.js`)
- Dodge invulnerability window: `450ms` at `16.5` velocity, jump force `11.2`, gravity `27.0`.
- Added finite-coordinate & world-boundary guard clamping out-of-bounds/NaN drift (`|x| > 65`, `z > 60`, `z < -115`) cleanly back to the active checkpoint coordinates.

### 1.5 Progression & Economy Integrity (`GameController.php`)
- Duplicate world completion XP exploit blocked: XP rewards apply strictly on first completion (`!$wasAlreadyCompleted`).
- Dual-ending state flags (`ending_a_achieved`, `ending_b_achieved`) preserved permanently across replays, alongside dedicated Save Slot 4 for New Game+.
