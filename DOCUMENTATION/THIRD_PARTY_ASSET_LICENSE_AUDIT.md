# AERVYN: ECHOES OF TIME — Third-Party Asset & License Audit

**Product:** AERVYN: ECHOES OF TIME (`v1.1.2`)  
**Audit Date:** December 1, 2026  
**Scope:** Complete inventory of source code, branding graphics, screenshots, 3D geometry/shaders, audio synthesis, fonts, icons, and unused template files in `E:\AERVYN\`.

---

## 1. Original Custom Code & Procedural Runtime Assets (Seller-Authored)

| Asset / System | Path | Author / Source | License / Ownership | Commercial Use | Modification | Redistribution | Required Notices | Proof / Reference |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Backend Laravel 12 Application** | `backend/app/`, `backend/database/`, `backend/routes/`, `backend/tests/` | Seller Original Work (built atop Laravel 12 framework) | Proprietary Seller IP | Per License Model | Per License Model | Per License Model | None beyond framework notices | Custom PHP application modules |
| **Frontend React / R3F Application** | `frontend/src/` (excluding `src/assets/` template leftovers) | Seller Original Work | Proprietary Seller IP | Per License Model | Per License Model | Per License Model | None beyond OSS notices | Custom React/Three.js modules |
| **3D Worlds (Worlds 1–4)** | `frontend/src/game/worlds/{lost-kingdom,broken-present,fractured-future,last-timeline}/` | Procedural Three.js Code (Seller) | Proprietary Seller IP | Yes (per agreement) | Per License Model | Per License Model | None | Runtime-generated geometries (`.fbx`/`.glb` external models = 0) |
| **3D Characters & Boss Rig** | `frontend/src/game/characters/PlayerCharacter.jsx`, `ChronarchBoss.jsx` | Procedural Three.js Code (Seller) | Proprietary Seller IP | Yes (per agreement) | Per License Model | Per License Model | None | Code-synthesized meshes & animations |
| **Custom Shaders & VFX** | `frontend/src/game/vfx/TemporalShaders.js`, `TemporalParticles.jsx`, `ElectricalArc.jsx` | Custom GLSL / Three.js Code (Seller) | Proprietary Seller IP | Yes (per agreement) | Per License Model | Per License Model | None | Inline shader source |
| **Web Audio API Synthesizer** | `frontend/src/game/audio/*.js`, `frontend/src/game/systems/AudioSystem.js` | Real-Time Oscillator/Noise Synthesis (Seller) | Proprietary Seller IP | Yes (per agreement) | Per License Model | Per License Model | None | Zero bundled `.mp3`/`.wav`/`.ogg` sample packs |
| **Official AERVYN Logo** | `frontend/public/assets/aervyn-logo.png` | Studio Original Asset (Seller) | Proprietary Seller Trademark / Artwork | Preserved default; transferable only if Model 1 IP assignment specifies | Do not alter trademark without ownership transfer | Restricted unless Model 1 | Preserve Seller mark on unbranded defaults | Existing official project logo (`E:\AERVYN\frontend\public\assets\aervyn-logo.png`) |
| **In-Engine Showcase Captures (8 PNGs)** | `frontend/public/assets/screenshots/*.png` | Captured from AERVYN WebGL runtime | Proprietary Seller IP | Per License Model | Per License Model | Per License Model | None | Generated directly from AERVYN scenes |

---

## 2. Fonts, Icons & External Libraries

| Asset / Category | Source / File | Author / Publisher | License Type | Attribution Required | Commercial Use | Modification | Redistribution | Proof / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Typography** | System UI font stack (`frontend/src/styles/theme.css`) | Local OS Fonts (`-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`, `Arial`) | OS-Provided Runtime Stack | None (no font files redistributed) | Yes | N/A | Zero `.woff`/`.ttf` bundled | Inspected `theme.css` & `index.html` (no Google Fonts CDN) |
| **UI Iconography** | `lucide-react` (`^1.80.0`) | Lucide Contributors | **ISC License** | Retain ISC notice in bundle/notices | Yes | Yes | Yes (ISC) | `node_modules/lucide-react/package.json` |
| **3D / Web Libraries** | `three`, `@react-three/fiber`, `@react-three/drei`, `react`, `axios`, `laravel/*`, etc. | Upstream OSS Authors | MIT / BSD-3-Clause / BSD-2-Clause / Apache-2.0 / 0BSD / BlueOak-1.0.0 | Retain copyright & permission notices | Yes | Yes | Yes (per license) | Verified via `composer.lock` & `package-lock.json` |
| **Animation Engine** | `gsap` (`^3.15.1`) | GreenSock / Webflow | **Standard 'No Charge' License** (`https://gsap.com/standard-license`) | Yes (keep license header) | Conditional (review terms if charging end users / reselling multi-client) | Restricted per GSAP license | Restricted (no standalone redistribution) | **`FLAGGED FOR LEGAL REVIEW`** — Not MIT (`node_modules/gsap/package.json`) |

---

## 3. Flagged Scaffold Leftovers & Unknown/Excluded Items

The following static files exist in the repository from initial `create-vite` project scaffolding. They are **NOT** authored by Seller, **NOT** referenced by active source code, and must **NEVER** be claimed as Seller IP in buyer contracts:

| File Path | Detected Origin | Active Usage | Rights Status | Required Handling |
| :--- | :--- | :--- | :--- | :--- |
| `frontend/public/favicon.svg` | Default Vite v6–v8 purple spark SVG | **Unused** (active favicon in `index.html` & `BrandingController` is `/assets/aervyn-logo.png`) | **FLAGGED — Vite Brand Artwork** | Exclude from IP transfer; optionally delete before white-label distribution |
| `frontend/public/icons.svg` | Vite template SVG sprite | **Unused** | **FLAGGED — Template Artifact** | Exclude from IP claims |
| `frontend/src/assets/vite.svg` | Vite official logo | **Unused** | **FLAGGED — VoidZero/Vite Trademark** | Exclude from IP ownership |
| `frontend/src/assets/react.svg` | React official atom logo | **Unused** | **FLAGGED — Meta/React Brand Artwork** | Exclude from IP ownership |
| `frontend/src/assets/hero.png` | `create-vite` template sample PNG | **Unused** | **FLAGGED — Unverified Template Image** | Exclude from IP ownership & commercial claims |

- **Purchased Stock Assets:** **None** (`0` third-party `.glb`, `.fbx`, `.wav`, `.mp3`, or stock photo packs bundled).
- **External AI/Generated Media Packs:** **None** embedded in runtime game assets.
- **Flagged Dependency Metadata:** `webgl-constants@1.1.1` has an empty `"license"` field in `package.json` (`UNKNOWN` in lockfile automated scanners), **however manual inspection of `node_modules/webgl-constants/LICENSE` confirms an explicit MIT License (Copyright 2019 Tim van Scherpenzeel)**. Keep its `LICENSE` file intact in notices.
