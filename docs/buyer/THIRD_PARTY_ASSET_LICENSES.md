# AERVYN: ECHOES OF TIME — Commercial Buyer Third-Party Asset & Dependency License Audit

**Audit Date:** December 3, 2026  
**Sources:** `backend/composer.lock`, `frontend/package.json`, `frontend/package-lock.json`, and bundled `LICENSE` files.  
**Rule:** Only verified license facts are stated below; commercial distribution under non-OSI terms requires legal verification.

---

## 1. Visual, 3D Geometry & Audio Assets

| Asset Category | Source / Origin | License / Rights Status | Commercial Status | Notes |
|---|---|---|---|---|
| **Official Game Logo (`frontend/public/assets/aervyn-logo.png`)** | Seller-authored proprietary branding (`3,003,207` bytes) | Proprietary Seller IP | Transfers / Licensed strictly per executed Commercial Agreement | Do not alter or bypass white-label reset rules |
| **3D Environments, Props, Characters, Enemies, VFX** | Procedural Three.js / R3F TypeScript/JS modules in `frontend/src/game/` | Proprietary Seller Source Code | Transfers / Licensed per Commercial Agreement | Zero external `.glb`/`.fbx`/`.png` third-party texture packs bundled |
| **Sound Effects, Ambient & Dialogue Audio** | Procedural Web Audio API synthesis (`AudioSystem.js`, `AudioManager.js`, `MusicManager.js`, `AmbientManager.js`, `VoiceManager.js`) | Proprietary Seller Source Code | Transfers / Licensed per Commercial Agreement | Zero external `.mp3`/`.wav` stock audio packs bundled |
| **System Typography** | Client system font stack (`Segoe UI`, `Roboto`, `Arial`, `Consolas`, monospace) | OS-resident | Standard OS font metrics | Zero paid external font binaries bundled |

---

## 2. Frontend NPM Dependencies (`frontend/package.json` & `package-lock.json`)

| Dependency | Version Range | License | Usage | Commercial Status | Attribution / Limitation |
|---|---|---|---|---|---|
| `react` & `react-dom` | `^19.3.1` | `MIT` | UI runtime | Permitted commercially | Preserve copyright notice |
| `react-router-dom` | `^7.18.7` | `MIT` | Client routing | Permitted commercially | Preserve copyright notice |
| `three` | `^0.187.0` | `MIT` | Core WebGL 3D engine | Permitted commercially | Preserve copyright notice |
| `@react-three/fiber` | `^9.8.2` | `MIT` | React Three.js reconciler | Permitted commercially | Preserve copyright notice |
| `@react-three/drei` | `^10.7.9` | `MIT` | R3F scene helpers (`Stars`, `Float`, etc.) | Permitted commercially | Preserve copyright notice |
| `lucide-react` | `^1.80.0` | `ISC` | UI SVG icon components | Permitted commercially | Preserve ISC notice |
| `axios` | `^1.21.1` | `MIT` | REST HTTP client | Permitted commercially | Preserve copyright notice |
| **`gsap`** | `^3.15.1` | **GSAP / Webflow Standard "No Charge" License** | Tween / cinematic animation | **LICENSE STATUS: NEEDS VERIFICATION FOR COMMERCIAL / PAID MULTI-TENANT DISTRIBUTION** | Review `https://gsap.com/standard-license` with buyer legal counsel; non-OSI license |
| `webgl-constants` (transitive) | `1.1.1` | `MIT` (verified in `node_modules/webgl-constants/LICENSE`) | WebGL enums | Permitted commercially | `package.json` omitted field; `LICENSE` file on disk verified MIT |
| `vite`, `eslint`, `@vitejs/plugin-react` | Dev only | `MIT` / `ISC` | Local build/lint tooling | Not shipped in `frontend/dist/` | Transitive `cross-spawn` patched to `7.1.2` (`0` npm audit vulns) |

---

## 3. Backend Composer Dependencies (`backend/composer.json` & `composer.lock`)

| Dependency | Version | License | Usage | Attribution / Limitation |
|---|---|---|---|---|
| `laravel/framework` | `^12.0` (`12.74.0`) | `MIT` | Backend API framework | Preserve copyright notice |
| `laravel/sanctum` | `^4.0` | `MIT` | Token authentication | Preserve copyright notice |
| `laravel/tinker` | `^2.10.1` | `MIT` | CLI REPL utility | Preserve copyright notice |
| `nette/schema`, `nette/utils` (transitive) | `v1.4.0`, `v4.1.6` | Multi-licensed (`BSD-3-Clause`, `GPL-2.0`, `GPL-3.0`) | Symfony/Laravel validation | Elect **`BSD-3-Clause`** (permissive) per `DEPENDENCY_LICENSE_MANIFEST.md` |
| `phpunit/*`, `fakerphp/faker`, `mockery/*`, `laravel/pint`, `laravel/sail` | Dev only | `MIT` / `BSD-3-Clause` | Testing only (`--no-dev` excludes in production) | Never ship `vendor/` from dev machine; run `composer install --no-dev` cleanly |
