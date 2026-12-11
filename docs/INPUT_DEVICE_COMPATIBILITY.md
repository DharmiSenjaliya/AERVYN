# AERVYN: ECHOES OF TIME — INPUT DEVICE COMPATIBILITY MATRIX

> **Updated:** 2026-12-05  

---

## 1. Browser & Web API Support

| Capability | Web API / Standard | Supported Environments | Graceful Fallback |
| :--- | :--- | :--- | :--- |
| **Controller Detection & Polling** | `navigator.getGamepads()`, `gamepadconnected`, `gamepaddisconnected` | Chromium desktop browsers (Chrome, Edge), Firefox desktop (secure context `https:` or `http://localhost`) | Shows `Gamepad API Unsupported in Current Browser`; zero console/runtime errors; keyboard & touch remain unaffected |
| **Dual-Rumble Haptics** | `gamepad.vibrationActuator.playEffect('dual-rumble', ...)` | Supported Chromium builds & compatible controllers exposing `vibrationActuator` | Toggleable in Settings; no-ops cleanly (`return false`) when unsupported |
| **Keyboard & Mouse** | Standard `keydown` / `keyup` / `mousemove` / `mousedown` | All desktop & laptop browsers | Remappable 11 keys via `GameSettings` (`Controls` tab) |
| **Mobile & Tablet Touch** | `TouchEvent` virtual joystick & touch action buttons | Mobile/tablet viewports (`<= 840px` or `maxTouchPoints > 0`) | `MobileControls.jsx` untouched by gamepad polling unless explicit controller attached |

---

## 2. Layout Identification Scope & Disclosures

- Layout detection reads `gamepad.id` heuristics (`xbox` / `045e`, `dualshock` / `dualsense` / `054c` / `playstation`, `nintendo` / `pro controller` / `057e`, fallback `'generic'`).
- Standard W3C button order (`mapping === 'standard'`) is used by default; non-standard controllers can rebind any button cleanly under **Settings -> Controller**.
- **No Official Console Certification Claimed:** AERVYN does **not** claim Xbox, PlayStation, or Nintendo first-party hardware certification, nor adaptive trigger resistance (`PS5 DualSense Trigger Effect API` is outside browser Web Gamepad standards).
- **Physical Hardware Disclosure:** During this sprint, verification used **automated unit logic tests**, **backend PHPUnit feature tests**, and **headless Chromium Gamepad API simulation** (via `navigator.getGamepads()` + synthetic `gamepadconnected` / `gamepaddisconnected` events). Physical USB/Bluetooth console controller testing on physical Xbox/DualSense/Switch hardware was **not** executed in this automated sandbox and must be signed off on physical hardware by the buyer QA team before marketing hardware badges.
