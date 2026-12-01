# AERVYN: ECHOES OF TIME — BROWSER COMPATIBILITY REPORT

## 1. Compatibility Matrix

| Browser / Platform | WebGL 2.0 | Audio Init | Controls | Fullscreen / Responsive | Verification Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Google Chrome (Desktop)** | Supported | Supported (first-click unlock) | Keyboard + Mouse Pointer Lock | Supported (1024px–1920px verified) | Verified directly via Chromium WebGL headless execution (0 runtime errors). |
| **Microsoft Edge (Desktop)** | Supported | Supported | Keyboard + Mouse Pointer Lock | Supported | Chromium Blink/ANGLE parity. |
| **Mozilla Firefox (Desktop)** | Supported | Supported | Keyboard + Mouse | Expected compatible (WebGL 2.0 + Web Audio API standards) | Uses standard `Canvas`, `ResizeObserver`, and Web Audio APIs. |
| **Safari / macOS / iOS** | Supported (WebGL 2.0 on Safari 15+) | Click-gated `AudioContext` | Keyboard/Touch | Responsive; `-webkit-backdrop-filter` included | Trailer/Audio explicitly unlock `AudioContext` on user gesture. |
| **Android Chrome / Mobile Browser** | Supported | Touch-unlock | Virtual Touch Joystick + Touch Look + Jump/Sprint | Verified 360px, 390px, 430px, 768px (0px overflow) | `GraphicsQualityManager` auto-selects `MEDIUM` preset and caps `ULTRA` on mobile hardware. |

---

## 2. Graceful Fallbacks Implemented
1. **WebGL Disabled / Context Lost (`ScenePerformanceHelper.jsx`):**
   - `isWebGLAvailable()` probes `webgl2`/`webgl` capabilities before mounting `<Canvas>`.
   - Registers `webglcontextlost` event listeners and renders `WebGLFallback` UI with **Retry 3D Engine** and **Return Home** controls.
   - `CinematicTrailerPlayer.jsx` automatically switches to an HTML/CSS narrative storyboard card when WebGL is unavailable.
2. **Stalled Asset / Network Load (`LoadingScreen.jsx`):**
   - Displays a recovery panel after `stallTimeoutMs` offering **Retry Loading** and **Return Home**.
3. **Audio Autoplay Protection (`AudioSystem.js`, `CinematicTrailerPlayer.jsx`):**
   - Browsers block audio before user gesture; AERVYN initializes `AudioContext` safely inside user click handlers and silently catches autoplay rejections.
