# AERVYN: ECHOES OF TIME — Performance QA Report

**Release Candidate:** `1.0.0-rc.2`  
**Audit Date:** December 1, 2026  
**Measurement Rule:** Only directly observed measurements are recorded below (`NOT MEASURED` / `ENV CAVEAT` noted explicitly where hardware/network conditions apply).

---

## 1. Measured Performance Telemetry

| Metric | Measured Value | Test Device & Environment | Result |
|---|---|---|---|
| **Frontend Vite Build Time** | `1.08s` (`2958` modules) | Windows 11, Node v26.13.0, Vite v8.3.8 | PASS |
| **Main Entry Bundle Size** | `index.html`: `3.23 kB` (gzip `1.21 kB`) / Entry JS `index-*.js`: `67.54 kB` (gzip `16.61 kB`) | `frontend/dist/` production output | PASS (Route code-splitting active) |
| **Three.js Vendor Chunk** | `vendor-three-*.js`: `922.02 kB` (gzip `244.11 kB`) | `frontend/dist/assets/` | EXPECTED (`three` + `@react-three/fiber` + `drei` lazy-loaded on 3D routes only) |
| **Route Load Latency (Public Routes)** | `1824ms–1867ms` (incl. 1.6s render settle wait) | Windows 11 Headless Chrome (`1366x768`) + Vite preview (`127.0.0.1:4173`) | PASS |
| **Authenticated Player Route Latency** | `/player/dashboard`: `2246ms`, `/launcher`: `2231ms`, `/play`: `2227ms` (incl. 2.2s settle wait) | Windows 11 Headless Chrome + local Laravel HTTP server | PASS |
| **3D WebGL Frame Rate (Headless CPU Rasterizer)** | `2 FPS` (`WebKit WebGL` / ANGLE SwiftShader) | Headless Chrome with `--use-angle=swiftshader` (software CPU rasterizer; no hardware GPU bound in CLI sandbox) | EXPECTED SOFTWARE LIMITATION (Hardware GPU 60 FPS not directly benchmarked in headless CLI) |
| **N+1 Admin Dashboard World Query** | Fixed from per-world `PlayerProgress` loops (`1 + 2W` queries) to `1` grouped aggregate SQL query | `AdminDashboardController::stats()` | PASS (Optimized) |
| **Public CMS / Branding DB Load** | Cached via `Cache::remember` (`300s` TTL) with admin write/reset invalidation | `BrandingController` / `AdminProductContentController` | PASS |
| **Non-Destructive MySQL Backup Speed** | `40` tables, `430,293` bytes dumped in `< 1s` (`RC=0`) | Local MySQL 8.0 (`mysqldump --single-transaction --quick`) | PASS |

## 2. Memory & Render-Loop Improvements Applied
- **Chronarch Boss (`ChronarchBoss.jsx`):** Replaced stale per-frame React state dependency inside shockwave collision with `shockwaveScaleRef` to prevent missed collisions and redundant frame lag during attacks.
- **Game Engine Lifecycle (`GameEngine.jsx`):** Fixed `useEffect(..., [campaignEndingActive])` dependency bug that tore down and re-registered `DesktopControls`, `StoryManager`, `SideMissionManager`, and `SaveSystem` auto-save timers during campaign completion.
- **Enemy Telemetry (`EnemyEntity.jsx`):** Guarded enemy death/XP callbacks via `isDeadRef`/`currentHpRef` outside React state updaters to avoid duplicate frame triggers.
