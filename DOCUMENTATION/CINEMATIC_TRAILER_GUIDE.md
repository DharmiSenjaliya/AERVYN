# AERVYN: ECHOES OF TIME — CINEMATIC TRAILER GUIDE (PROMPT 21)

## 1. Architecture Overview
Rather than bundling multi-megabyte pre-rendered or fabricated video files, AERVYN ships a **Real-Time In-Engine WebGL 3D Cinematic Trailer** (`frontend/src/game/cinematics/CinematicTrailerPlayer.jsx`, accessible inline on `/` and fullscreen at `/trailer`).

The trailer mounts the actual AERVYN 3D world assemblies (`LostKingdom`, `BrokenPresent`, `FracturedFuture`, `LastTimeline`), `WeatherSystem`, `LightShaft`, and procedural `TemporalVortexStage` directly inside Three.js with smooth `easeInOut` camera choreography and synchronized procedural Web Audio (`MusicManager`, `AmbientManager`, `SFXManager`).

---

## 2. Included Trailer Cuts

| Cut ID | Label | Duration | Structure |
| :--- | :--- | :--- | :--- |
| `main` | Main Cinematic Trailer | `01:00` | Opening Void + Logo Reveal -> World 1 -> World 2 -> World 3 -> Zero Horizon Finale Hint -> Title & Tagline Reveal |
| `teaser` | Short Teaser Cut | `00:25` | Rapid cuts across Opening, Past, Present, Future, and Final Logo Card |
| `buyer` | Buyer Presentation Cut | `00:40` | Technical & commercial showcase highlighting procedural worlds, weather VFX, boss arena, and full-source handover |

---

## 3. Player Controls & Accessibility
- **Version Switcher (`role="tablist"`):** Switch dynamically between Main, Teaser, and Buyer Showcase edits.
- **Playback Transport:** Play / Pause, Restart / Replay, clickable timeline act scrubber bars.
- **Audio Synchronization:** Respects browser autoplay rules (initializes Web Audio context on user click) and includes Mute / Unmute toggle.
- **Subtitles (`CC`):** Accessible `aria-live="polite"` narrative captions per act with toggle button.
- **Fullscreen Mode:** Native Fullscreen API toggle with responsive mobile aspect scaling.
- **Non-WebGL Fallback:** Automatically detects WebGL availability (`isWebGLAvailable()`) and renders an honest storyboard fallback card if WebGL is disabled or context is lost.

---

## 4. Admin CMS Configuration
Administrators can update `trailer_title`, `trailer_subtitle`, and `trailer_default_cut` (`main` | `teaser` | `buyer`) via `/admin/product-content` (`AdminProductContentController`).
