# AERVYN: ECHOES OF TIME
## PLAYER SETTINGS & ACCESSIBILITY SPECIFICATION

**Product:** AERVYN: ECHOES OF TIME  
**Release Phase:** Prompt 18  

---

## 1. Overview

AERVYN provides players with a granular, 7-category settings menu accessible via `[ESC] -> Game Settings`:

1. **Gameplay:** Autosave interval (15s, 25s, 60s), interaction prompts `[E]`, camera shake toggle, auto-align camera.
2. **Graphics:** Presets (`LOW`, `MEDIUM`, `HIGH`, `ULTRA`), real-time shadows toggle, temporal bloom toggle, target FPS limiter, resolution scaling.
3. **Audio:** Master volume, music volume, SFX volume, ambience volume, mute toggle.
4. **Controls:** Mouse sensitivity, invert Y-axis, mobile on-screen controls opacity.
5. **Accessibility:**
   - **Reduced Motion:** Minimizes camera shake, removes heavy distortion shaders, and softens screen-space vignettes.
   - **High Contrast:** Amplifies text borders and HUD visibility.
   - **Subtitles:** On/off independently for all dialogue and cutscenes.
6. **Account:** Player profile status, level, current XP.
7. **Data & Privacy:** Save slot management and local cache clearance.

---

## 2. Storage & Persistence

All preferences are stored safely in `localStorage` under `aervyn_game_settings_v2` and `aervyn_graphics_quality`. No sensitive credentials or tokens are stored in player settings.
