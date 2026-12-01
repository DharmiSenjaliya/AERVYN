# AERVYN: ECHOES OF TIME — Mobile Performance & Adaptive Presets (`v1.1.2`)

## Mobile Graphics Profile Adaptation (`GraphicsQualityManager.js`)
- Automatically detects touch devices or viewport `<= 840px` (`isMobileDevice`) and selects `medium` as default rather than `high` or `ultra`.
- Caps mobile `maxDpr` at `1.25`, defaults mobile target framerate to `30 FPS`, clamps weather/ambient dust particles under low/medium tiers (`40`/`120`), disables expensive bloom/distortion shaders on `low`, and preserves full touch-control responsiveness (`MobileControls.jsx`, `VirtualJoystick.jsx`).

## Verified Mobile Viewport Quality
- Verified via headless Chrome CDP (`live_advanced_ops_smoke.mjs`, `live_analytics_qa.mjs`): **`0px` horizontal overflow** across `360x800`, `390x844`, `430x932`, and `768x1024`, zero console/runtime errors, and live WebGL `<canvas>` rendering cleanly.
- **Untested Limitation:** Sustained physical thermal throttling / battery draw metrics across real Android/iOS hardware were not executed in this desktop Chromium environment (`NOT MEASURED`).
