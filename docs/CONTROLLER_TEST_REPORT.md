# AERVYN: ECHOES OF TIME — CONTROLLER & INPUT REGRESSION TEST REPORT

> **Date:** 2026-12-05  
> **Classification Rule:** All tests executed locally are strictly separated between **Simulated / Automated Browser Tests** vs **Not Executed (Physical Console Hardware)**.

---

## 1. Automated Backend & Privacy Telemetry Tests (`PHPUnit`)
- Suite: `tests/Feature/InputDeviceTelemetryAndControllerPrefsTest.php` + Full Regression Suite (`run_backend_isolated_tests.ps1`).
- Covers:
  - Saving and loading controller preferences (`gamepad.moveSensitivity`, `moveDeadzone`, `cameraSensitivity`, `invertY`, `vibrationEnabled`, custom button `mappings`) inside `/api/player/preferences`.
  - Recording `INPUT_DEVICE_ACTIVE` and `CONTROLLER_CONNECTED` events cleanly, stripping disallowed fingerprint fields, honoring withdrawn `optional_analytics` consent (`PrivacyConsent`), and verifying `/api/admin/analytics` aggregated `input_devices` counts.

---

## 2. Automated Frontend & Simulated Browser Gamepad API Tests
Executed via Node logic validation + Headless Chrome CDP simulation (`controller_sim_test.mjs`) against the production Vite build:

| Scenario | Test Method | Verification Scope |
| :--- | :--- | :--- |
| **Controller Connect & Disconnect Events** | Simulated `gamepadconnected` / `gamepaddisconnected` + `navigator.getGamepads()` mock | Verified `InputDeviceManager` detects controller, updates badge/toast, and resets state cleanly on disconnect |
| **Reconnection & Multi-Controller Switching** | Simulated 2 controllers (index `0` Xbox-like + index `1` DualSense-like) | Verified layout detection (`xbox` vs `playstation`), active count `2`, and automatic switch on active input |
| **Deadzone & Diagonal Analog Normalization** | Pure unit test of `applyRadialDeadzone` and `CharacterController` analog magnitude | Confirmed inputs inside deadzone produce `(0, 0)` and diagonal `(1, 1)` normalizes safely without overshoot |
| **Camera Orbit, Sensitivity & X/Y Inversion** | Simulated Right Stick input with `invertX` / `invertY` + `consumeLookDelta` | Verified smooth bounded deltas and instant axis inversion |
| **Menu Navigation & Focus Restoration** | Simulated D-Pad navigation + `A` confirm + `B` cancel inside `PauseMenu` -> `GameSettings` (`Controller` tab) | Verified `.aervyn-gamepad-focused` highlight ring, tab switch, and clean modal close |
| **Dynamic Prompts & Device Switching** | Simulated active switch `Keyboard` -> `Xbox` -> `PlayStation` -> `Keyboard` | Verified HUD & Controls labels switch cleanly (`E` <-> `X` <-> `□`) without reloading 3D scene |
| **Vibration / Haptics Fallback** | Tested both `vibrationActuator.playEffect` mock and missing `vibrationActuator` | Confirmed rate-limited call when supported and zero errors when unsupported |
| **Unsupported Browser Gamepad API** | Tested environment with `navigator.getGamepads = undefined` | Confirmed `isSupported() === false`, clean standby message, and zero uncaught errors |
| **Keyboard & Mobile Touch Regression** | Existing `clean_delivery_smoke.mjs` + desktop WASD & mobile `390x844` checks | Confirmed zero interference on WASD/mouse or mobile viewport |

---

## 3. Physical Hardware Testing Status
- **Physical Xbox / PlayStation DualSense / Nintendo Pro Controller Hardware:** **NOT EXECUTED** inside this automated environment (requires physical USB/Bluetooth hardware attachment by human QA).
