# AERVYN: ECHOES OF TIME — ACCESSIBILITY & PLAYER CONTROLS GUIDE

> **Product:** AERVYN: ECHOES OF TIME  
> **Updated:** 2026-12-04  

---

## 1. Accessibility Controls & Where They Take Effect

AERVYN persists player accessibility preferences locally for guests (`localStorage`: `aervyn_game_settings_v2`) and on the Sanctum backend for logged-in players (`GET/PUT /api/player/preferences` stored in `users.accessibility_preferences`).

| Control | Options / Range | Actual Runtime Behavior |
| :--- | :--- | :--- |
| **Interface Text Scale** | `90%`, `100%`, `115%`, `130%` | Updates CSS `--aervyn-text-scale` on `<html>`, scaling proportional `rem` UI typography live without page reload. |
| **High-Contrast Mode** | `On` / `Off` | Adds `.aervyn-high-contrast` on `<html>`, raising card border opacity, outline thickness, cyan/gold/text luminance contrast, and dialogue panel contrast. |
| **Reduced Motion** | `On` / `Off` (plus OS `prefers-reduced-motion`) | Adds `.aervyn-reduced-motion` CSS kill-switch on transitions/animations, disables camera shake in `CinematicCamera.js`, and tones down `TemporalScreenEffects.jsx` and `GraphicsQualityManager`. |
| **Camera Shake** | `On` / `Off` | Directly suppresses `CinematicCamera.js` shot shake offsets during cutscenes and hazard triggers. |
| **Temporal Screen Effects** | `Full` / `Reduced` / `Off` | Controls vignette blur, glow intensity, or complete disabling of Time Freeze / Rewind / Echo full-screen overlays in `TemporalScreenEffects.jsx`. |
| **Subtitles Toggle** | `On` / `Off` | Controls cutscene caption visibility in `CutsceneOverlay.jsx`. |
| **Subtitle Size & Backdrop** | `Small`/`Medium`/`Large` & `None`/`Subtle`/`Solid` | Dynamically resizes font scale and background opacity/contrast in both `DialogueOverlay.jsx` and `CutsceneOverlay.jsx`. |
| **Subtitle Language** | Any enabled language (`en`, `gu`, `hi`, `es`, `fr`, `de`, `ja`, `pt`, `ar`) | Lets players view dialogue/cutscene subtitles independently from the main UI language. |
| **Speaker Name Badges** | `On` / `Off` | Shows or hides speaker portrait indicator + title badges in `DialogueOverlay.jsx`. |
| **Audio Mix Channels** | Master, Music, SFX, Ambience, Voice/Blips, UI + Mute | Independent `0–100%` sliders wired directly into `AudioSystem.js` gain buses. |
| **Desktop Keybindings** | Interactive remapping for 11 actions + Reset | Click-to-bind capture in `GameSettings` (`Controls` tab) updating `DesktopControls.js` live (movement, jump, sprint, interact, attack, dodge, inventory, journal) and `ControlsModal.jsx`. |
| **Hold vs Toggle Accessibility** | `Toggle Sprint` & `Toggle Defend` | Allows single-press sprint (`DesktopControls.js`) and single right-click shield toggle (`toggleBlock`) instead of requiring sustained holds. |
| **Camera Pitch & Sensitivity** | Mouse Sensitivity (`0.5x–3.0x`), Mobile Touch (`0.4x–2.5x`), Invert Y | Live scaling in `DesktopControls.js`, `MobileControls.jsx`, and `ThirdPersonCamera.jsx`. |

---

## 2. Color-Independent & Keyboard Navigation Notes

- Interactive buttons, modals, HUD action pills, and public navigation include focus rings (`:focus-visible`, elevated in High-Contrast mode) and `.skip-to-content` skip link on public layouts.
- Status indicators in Admin and Game menus pair icons and uppercase text labels (`ENABLED`/`DISABLED`, `SAVED`/`FAILED`, `PENDING REVIEW`/`PUBLISHED`) with bordered badges so status is never conveyed solely by hue.
- Mobile touch overlays (`MobileControls.jsx`) include descriptive `aria-label` attributes (`Toggle Sprint`, `Jump`, `Interact [E]`) and scale with `mobileSensitivity`.

---

## 3. Honest Current Accessibility Limitations

- Full screen-reader narration for the 3D WebGL spatial world itself is not available (standard WebGL canvas constraint); keyboard shortcuts, subtitles, and semantic HTML panels cover menus, dialogues, cutscenes, and HUD telemetry.
- Gamepad/controller hardware mapping API (`navigator.getGamepads`) is not implemented in this browser release; desktop keyboard/mouse remapping and mobile virtual joystick touch controls are active.
