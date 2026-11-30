# AERVYN: ECHOES OF TIME
## PLAYER SETTINGS & ACCESSIBILITY SPECIFICATION

**Product:** AERVYN: ECHOES OF TIME  
**Release Phase:** Prompt 19 (Audio & Sound Engine Upgrade)  

---

## 1. Overview

AERVYN provides players with a granular, 7-category settings menu accessible via `[ESC] -> Game Settings`:

1. **Gameplay:** Autosave interval (15s, 25s, 60s), interaction prompts `[E]`, camera shake toggle, auto-align camera.
2. **Graphics:** Presets (`LOW`, `MEDIUM`, `HIGH`, `ULTRA`), real-time shadows toggle, temporal bloom toggle, target FPS limiter (`30 FPS`, `60 FPS`, `Uncapped`), resolution scaling.
3. **Audio (6 Independent Channels + Master):**
   - **Master Volume:** (0 - 100%) Overall gain across all synthesizer nodes.
   - **Sound Effects (SFX):** (0 - 100%) Footsteps, combat impacts, abilities, hazard discharges.
   - **Music & Cinematic Score:** (0 - 100%) Adaptive Dorian procedural composition layers.
   - **Environmental Ambience:** (0 - 100%) Continuous wind, rain, 60Hz hum, and cosmic void drones.
   - **Voice & Dialogue Timbre:** (0 - 100%) Character frequency registers and acoustic typewriter blips.
   - **Interface & HUD UI:** (0 - 100%) Button clicks, menu hovers, checkpoints, toasts.
   - **Mute All Audio:** Instant master bus clamp to 0 volume.
4. **Controls:** Mouse sensitivity (0.5x to 3.0x), invert Y-axis, mobile on-screen controls opacity, keybindings modal view.
5. **Accessibility & Subtitles:**
   - **Reduced Motion:** Minimizes camera shake, removes heavy distortion shaders, and softens screen-space vignettes.
   - **High Contrast:** Amplifies text borders and HUD visibility against 3D environments.
   - **Story Subtitles:** On/off independently for all dialogue and cutscenes.
   - **Subtitle Scale:** Small (90%), Medium (Standard 100%), Large (120%).
   - **Subtitle Background:** Translucent Minimal, Subtle Blur (Standard), Solid High-Contrast (`#050711`).
6. **Account:** Player profile status, level, current XP, active session telemetry.
7. **Data & Privacy:** Save slot management (Slots 1, 2, 3) and local offline sync cache clearance.

---

## 2. Real-Time Acoustic Ducking & Filter Dilation

- **Dialogue Ducking:** When NPCs speak (Archivist Eloria, Survivor Kael, Witness Orion, The Chronarch), the `Music` and `Ambient` channels automatically duck to 35% of player preference, restoring smoothly over 0.5s when speech concludes.
- **Time Freeze Filter Dilation:** Activating Time Freeze or Temporal Stasis abilities routes the master output through a biquad lowpass filter clamping from 22,050 Hz down to 480 Hz for an authentic acoustic time-dilation sensation.

---

## 3. Storage & Persistence

All preferences are stored safely in `localStorage` under `aervyn_game_settings_v2` and `aervyn_graphics_quality`. Settings synchronize seamlessly to `GameState` and `AudioMixer` on launch and on save. No sensitive credentials or tokens are stored in player settings.
