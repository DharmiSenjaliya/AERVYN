# AERVYN: ECHOES OF TIME — Release Manifest & Commercial Bill of Materials
**Official Product Name:** AERVYN: ECHOES OF TIME  
**Commercial Version:** `1.0.0` (single source of truth via `backend/config/app.php` `APP_VERSION` & `frontend/src/config/appConfig.js` `APP_VERSION`)  
**Release Target:** Commercial Asset Buyout & B2B Web Licensing Master  
**Release Date:** November 2026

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

## 3. Product Scope & Capabilities
- **Playable Campaign:** 4 fully realized temporal worlds:
  - *World 1:* The Lost Kingdom (Past • Year -840)
  - *World 2:* The Broken Present (Current Era • Year 2026)
  - *World 3:* The Fractured Future (Future Era • Year 2480)
  - *Final Chapter:* The Last Timeline (Convergence Horizon & The Chronarch Boss Battle)
- **Campaign Endings:** Dual narrative endings (*Ending A: The Weaver* vs. *Ending B: The Fracture*).
- **Gamification:** Player leveling, XP progression, 10+ persistent achievements, and global leaderboards.
- **Online Social Layer:** Search, friend requests, asynchronous time-trial duels, and privacy controls.
- **Administrative Suite:** 23 operational modules including player management, telemetry, feedback triage, and commercial inquiry CRM.
- **White-Label Customization:** Optional buyer branding, custom logo/favicon uploads, and CSS color theming.
- **Buyer Evaluation Demo:** Sandboxed evaluation slice at `/demo` isolated from production databases.
- **Production Operations & Infrastructure:** `GET /api/health` readiness endpoint, `/api/admin/operations-monitor` admin telemetry panel, 157 registered API endpoints, 20 database migrations (40 MySQL tables), upload script execution blocks (`.htaccess` + Nginx), and MySQL backup/recovery runbooks.

---

## 4. Hardware & Client Compatibility
- **WebGL Requirement:** WebGL 2.0 capable GPU hardware acceleration.
- **Supported Browsers:** Google Chrome 95+, Microsoft Edge 95+, Mozilla Firefox 95+, Apple Safari 15+.
- **Realistic Performance Expectations:**
  - Standard Laptops & Tablets: 30–45 FPS at Medium Graphics Preset.
  - Dedicated Desktop GPUs (GTX 1060+ / Apple Silicon): 60+ FPS at High/Ultra Preset.
- **Scope Clarification:** Engineered exclusively as a web-first browser game. Does not claim native PlayStation/Xbox console certification or AAA production budget status.
