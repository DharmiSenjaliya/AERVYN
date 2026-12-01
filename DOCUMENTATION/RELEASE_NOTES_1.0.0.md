# AERVYN: ECHOES OF TIME — Release Notes (`Version 1.0.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
**Version:** `1.0.0` (Commercial Production Release)  
**Release Date:** December 1, 2026  

---

## 1. Product Overview
**AERVYN: ECHOES OF TIME** is a browser-native, story-driven 3D action-adventure and puzzle web game powered by **React 19, Vite 8, Three.js / React Three Fiber, GSAP, Laravel 12 REST API, Laravel Sanctum, and MySQL 8.0+**.

It ships as a turnkey commercial web product combining a complete 4-world single-player campaign, cloud progression & multi-slot save/recovery, optional asynchronous social platform, 23-module Admin suite, public product website, and isolated B2B Buyer Demo Room.

---

## 2. Included Major Features
- **4 Playable Worlds + Dual Narrative Endings:**
  - *World 1:* The Lost Kingdom (Castle courtyard, stone rune dial puzzle, guardian combat, active Time Portal)
  - *World 2:* The Broken Present (City sector, ruins, subterranean lab, Phase Alignment puzzle, Time Core)
  - *World 3:* The Fractured Future (Floating islands, Resonator Spire, 3-phase world-space **Chronarch** Boss Battle with Standard & Hardcore scaling)
  - *World 4 (Final Chapter):* The Last Timeline (Zero Horizon Sanctum, Convergence decision leading independently to **Ending A: Restore the Timeline** or **Ending B: Create a New Timeline**)
- **Gameplay, Combat & Chrono Systems:** Real-time melee & dodge combat, 7 enemy archetypes, 5 unlockable Chrono Abilities with continuous cooldown decay, procedural 3D meshes, VFX trails, interactive environmental puzzles, NPCs, branching dialogue, side missions (14), collectibles (22), secrets (8), Achievements, Journal/Codex, and New Game+ (Slot 4).
- **Procedural Audio System:** Multi-bus Web Audio mixer (`AudioMixer`, `AudioManager`, `AmbientManager`, `MusicManager`, `VoiceManager`, `SpatialAudioSource`) with per-world Dorian music, epoch ambience, and clean route/scene fade teardown.
- **Player & Social Platform:** Registration/login, dashboard, profile, stats, achievements, leaderboards, friends, challenges, notifications, privacy settings, and moderation reports.
- **B2B Commercial Sales & Admin Tools:** Public product site, Interactive Buyer Demo Room (`/buyer-demo`), sandboxed `/demo` showcase, Presentation Deck (`/presentation`), Printable Brochure (`/brochure`), white-label branding CMS (`/admin/branding`), inquiry CRM, and `/api/admin/operations-monitor` telemetry.

---

## 3. Supported Platforms, Requirements & Known Limitations
- **Browsers:** Desktop & mobile modern browsers with WebGL 2.0 + Web Audio API support (live verified in Google Chrome Desktop & Mobile Emulation `360px`–`1920px`). Native console platforms (PlayStation/Xbox/Switch) are **not** claimed or targeted.
- **Known Limitations (Disclosed Honestly):**
  1. Browser matrix in CLI automation executed live on Chrome Headless ANGLE/SwiftShader (`2 FPS` CPU software rasterizer); native Firefox, Apple Safari, and physical mobile GPU hardware were not benchmarked directly inside this Windows CLI environment.
  2. `npm audit --omit=dev` flags 1 transitive build-tool advisory (`cross-spawn <=7.0.6` via `@react-three/drei -> cross-env` / `eslint`); it does not ship or execute inside the compiled static browser `dist/` bundle.
  3. Production hosting requires HTTPS, `APP_ENV=production`, `APP_DEBUG=false`, explicit `CORS_ALLOWED_ORIGINS` / `FRONTEND_URL`, and MySQL backups (`mysqldump`) configured per `DOCUMENTATION/PRODUCTION_DEPLOYMENT.md` and `PRODUCTION_MIGRATION_GUIDE.md`.
