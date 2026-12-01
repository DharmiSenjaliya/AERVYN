# AERVYN: ECHOES OF TIME — Release Manifest & Commercial Bill of Materials
**Official Product Name:** AERVYN: ECHOES OF TIME  
**Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
**Version:** `1.0.0` (single source of truth via `backend/config/app.php` `APP_VERSION`, `backend/.env.example`, `frontend/package.json`, and `frontend/src/config/appConfig.js`)  
**Release Type:** Commercial Production Release  
**Release Date:** December 1, 2026

---

## 1. Product Identification
- **Title:** AERVYN: ECHOES OF TIME
- **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.
- **Classification:** Commercial Web-Based 3D Action-Adventure & Puzzle Game
- **Delivery Model:** Turnkey source code handover, self-hostable, zero seat/platform royalties
- **Target Form Factors:** Desktop, Laptop, Tablet, and Mobile Browsers (via WebGL 2.0)

---

## 2. Core Technology Bill of Materials
| Subsystem | Primary Technology | Version Constraint |
|---|---|---|
| **Frontend Framework** | React | `^19.3.1` |
| **Bundler & Build Tool**| Vite | `^8.3.6` |
| **3D Rendering** | Three.js | `^0.187.0` |
| **3D Reconciler** | @react-three/fiber | `^9.8.2` |
| **3D Utilities** | @react-three/drei | `^10.7.9` |
| **UI Motion** | GSAP | `^3.15.1` |
| **Backend API** | Laravel | `^12.0` |
| **Language** | PHP | `^8.2` |
| **Authentication** | Laravel Sanctum | `^4.0` |
| **Relational Database** | MySQL | `8.0+` |
| **Audio Synthesis** | Web Audio API | Browser Native (Procedural) |

---

## 3. Product Scope & Verified Capabilities
- **Complete Story Campaign (4 Worlds + Final Chapter):**
  - *World 1:* The Lost Kingdom (Past Era • Rune Dial Puzzle, Guardian Combat, Time Portal)
  - *World 2:* The Broken Present (City Sector • Ruins, Subterranean Lab, Phase Alignment Puzzle, Time Core)
  - *World 3:* The Fractured Future (Sky Islands • Resonator Spire, 3-Phase World-Space **Chronarch Boss** Battle)
  - *Final Chapter:* The Last Timeline (Convergence Horizon • Final Narrative Choice)
- **Dual Campaign Endings:**
  - *Ending A:* **Restore the Timeline**
  - *Ending B:* **Create a New Timeline**
- **Gameplay & Content Systems:** Side Missions (14), Collectibles (22), Secrets (8), Combat & Chrono Abilities, Enemy AI (7 archetypes), Puzzle System, Branching Dialogue System, Cinematics, Procedural Web Audio System (`AudioMixer`, `MusicManager`, `AmbientManager`, `VoiceManager`), VFX System, Player Journal/Codex, and Inventory.
- **Account, Cloud Save & Social Layer:** Player Dashboard, 4-Slot Cloud Save & Crash Recovery (Slots 1–3 + New Game+ Slot 4), Achievements, Search, Friend Requests, Asynchronous Challenges, Privacy Settings, and Reporting.
- **Commercial, Demo & Admin Platform:** 23-Module Admin Panel (`/admin/*`), Operations Monitor (`/api/admin/operations-monitor`), Public Health Check (`/api/health`), Sandboxed Buyer Demo (`/demo` & `/buyer-demo`), Buyer Inquiry CRM, and White-Label Branding Architecture (`/admin/branding`).
- **Infrastructure Readiness:** 157 registered API endpoints, 20 database migrations (40 MySQL tables), production CORS origin filtering (`backend/config/cors.php`), upload script execution bans (`.htaccess` & Nginx), and verified MySQL backup/restore runbooks.

---

## 4. Hardware & Client Compatibility
- **WebGL Requirement:** WebGL 2.0 capable GPU hardware acceleration.
- **Supported Browsers:** Google Chrome 95+, Microsoft Edge 95+, Mozilla Firefox 95+, Apple Safari 15+.
- **Realistic Performance Expectations:**
  - Standard Laptops & Tablets: 30–45 FPS at Medium Graphics Preset.
  - Dedicated Desktop GPUs (GTX 1060+ / Apple Silicon): 60+ FPS at High/Ultra Preset.
- **Scope Clarification:** Engineered exclusively as a web-first browser game. Does not claim native PlayStation/Xbox console certification or AAA production budget status.
