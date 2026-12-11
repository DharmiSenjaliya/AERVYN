# AERVYN: ECHOES OF TIME — GAMEPAD & CONTROLLER SYSTEM GUIDE

> **Product:** AERVYN: ECHOES OF TIME  
> **Updated:** 2026-12-05  

---

## 1. Architecture Overview

AERVYN extends its unified input layer (`DesktopControls.js` + `MobileControls.jsx` + `CharacterController.js` + `ThirdPersonCamera.jsx`) using the W3C **Browser Gamepad API** (`navigator.getGamepads()`, `gamepadconnected`, `gamepaddisconnected`):

- **`InputDeviceManager.js`:** Tracks the last active input device (`keyboard` | `gamepad` | `touch`), controller connection metadata (`connectedCount`, `activeIndex`, `layout`, `vibrationSupported`), and dynamic button prompt formatting without causing per-frame React re-renders.
- **`GamepadManager.js`:** Polls active controllers on `requestAnimationFrame` only while the tab is visible and focused (`visibilitychange` & `blur` safety), applies radial stick deadzones (`applyRadialDeadzone`), normalizes diagonal movement vectors smoothly, enforces configurable camera sensitivity/deadzone/speed-clamps/axis-inversion, handles multiple controllers, safely dispatches haptics (`vibrationActuator.playEffect`), and prevents stuck inputs upon controller disconnection.
- **`GamepadMenuController.js`:** Global UI focus navigator supporting D-Pad and Left Stick navigation, visible `.aervyn-gamepad-focused` console highlight ring, `A / Cross` confirm, `B / Circle` cancel/back, and modal focus restoration across Main Menu, Pause Menu, Settings, Inventory, Dialogue Choices, Cutscenes, Victory, and Game Over overlays.
- **`ControllerSettingsPanel.jsx`:** Settings tab under `GameSettings` (`Controller`) allowing players to enable/disable gamepad input, adjust sensitivities and deadzones, toggle camera X/Y inversion, toggle haptics, switch active controller slot when multiple are connected, remap all 12 standard actions, restore defaults, and run a live input/rumble test.

---

## 2. Seamless Input Device Switching & Stability Guarantees

- Switching between **Keyboard/Mouse**, **Controller**, and **Touchscreen** happens automatically on intentional input (`keydown`/`mousedown`/`mousemove`, stick movement past deadzone or button press, or `touchstart`).
- Switching input devices **never** resets character world coordinates, camera yaw/pitch, save status, or mission progression.
- Disconnecting a controller or switching browser tabs immediately zeroes active movement and camera deltas and releases held actions (such as Temporal Shield Block).
- If `navigator.getGamepads` is unavailable in an environment or iframe policy, AERVYN reports `supported: false` cleanly with zero runtime exceptions.

---

## 3. Privacy-Safe Input Device Analytics

- Withdrawn `optional_analytics` consent (`PrivacyConsent`) is honored server-side in `TelemetryService`.
- Only coarse aggregated counters (`keyboard_mouse`, `gamepad`, `touchscreen`, `controller_connected`, `controller_failures`, and generic layout family `xbox | playstation | nintendo | generic`) are accepted (`TelemetryService::ALLOWED_META_KEYS`) and summarized on `/admin/analytics` (`AdminAnalyticsController::index()`). Raw controller hardware serials or browser fingerprints are never stored.
