# AERVYN: ECHOES OF TIME — SCREENSHOT GALLERY & CAPTURE GUIDE

## 1. Real Captured Screenshots Directory
All public showcase screenshots live in `frontend/public/assets/screenshots/` and were captured directly from the compiled AERVYN Vite production build rendered via Chromium WebGL (`SwiftShader` / `ANGLE`) at `1280x720`:

| File | Category | Content Captured |
| :--- | :--- | :--- |
| `world-1-lost-kingdom.png` | 3D Story Worlds | World 1 courtyard sandstone ruins, Chrono Keystone, collectibles, and glowing portal |
| `world-2-broken-present.png` | 3D Story Worlds | World 2 metropolis ruins, temporal ripple anomaly, and cyberpunk lighting |
| `world-3-fractured-future.png` | 3D Story Worlds | World 3 floating sky islands, glowing phase bridge, and soaring Research Spire |
| `world-final-last-timeline.png` | 3D Story Worlds | Final Chapter Zero Horizon synchronization dais and Primordial Core |
| `gameplay-demo-hud.png` | Gameplay & Launcher | Live `/demo` evaluation slice with active avatar, ruins, and HUD objectives |
| `game-launcher.png` | Gameplay & Launcher | Multi-slot cloud Save Launcher (`/launcher`) |
| `buyer-presentation.png` | Buyer & Presentation | 10-section Executive Presentation Mode (`/presentation`) |
| `buyer-demo-hub.png` | Buyer & Presentation | Interactive B2B Buyer Demo Room & WebGL compatibility checker (`/buyer-demo`) |

---

## 2. Gallery Implementation Details (`LandingPage.jsx`)
- **World / Category Filtering:** `All Captures (8)`, `3D Story Worlds (4)`, `Gameplay & Launcher (2)`, `Buyer Showcase & Deck (2)`.
- **Performance:** Uses `loading="lazy"` and `decoding="async"` on gallery thumbnails.
- **Accessible Lightbox:** Fullscreen modal (`role="dialog"`, `aria-modal="true"`) supporting keyboard `Escape`, `ArrowLeft`, and `ArrowRight` navigation plus descriptive `alt` text.

---

## 3. Refreshing Captures Workflow
1. Build the latest frontend bundle:
   ```powershell
   cd E:\AERVYN\frontend
   npm run build
   ```
2. Launch `npx vite preview --port 4179` and open `/trailer/stage?act=world_1&clean=1` (or `world_2`, `world_3`, `world_final`), `/demo`, `/launcher`, `/presentation`, and `/buyer-demo` at `1280x720`.
3. Save updated `.png` captures to `frontend/public/assets/screenshots/`.
