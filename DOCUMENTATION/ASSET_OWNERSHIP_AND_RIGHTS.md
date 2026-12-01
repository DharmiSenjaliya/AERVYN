# AERVYN: ECHOES OF TIME — Asset Ownership & Intellectual Property Matrix

**Product Version:** `1.1.2`  
**Audit Date:** December 1, 2026  

This matrix separates what Seller owns and can contractually license or assign from third-party libraries and excluded scaffold leftovers.

---

## Category A — Seller-Authored Original Assets (Eligible for Assignment under Model 1 or Licensing under Models 2–5)

| Asset / Component | Location | Transferable Under Model 1? | Retains Seller IP Under Models 2–5? | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Custom Laravel 12 Backend Application** | `backend/app/`, `backend/routes/`, `backend/database/`, `backend/tests/` | Yes | Yes (Seller retains copyright) | Clean modular architecture built above Laravel framework |
| **Custom React + Three.js Game & Portals** | `frontend/src/pages/`, `frontend/src/layouts/`, `frontend/src/components/`, `frontend/src/game/` | Yes | Yes (Seller retains copyright) | Procedural 3D worlds, AI, combat, boss, dialogue, UI, audio synthesis |
| **Official AERVYN Brand Identity** | `frontend/public/assets/aervyn-logo.png`, Title & Tagline | Only if explicitly specified in Model 1 Agreement | Yes — **Protected Brand Default** | White-label buyers replace logo visually while keeping Seller mark for AERVYN itself |
| **In-Engine Captures (8 Screenshots)** | `frontend/public/assets/screenshots/*.png` | Yes | Yes | Captured directly from AERVYN WebGL runtime |
| **Deployment Configs, Scripts & Documentation** | `deployment/`, `scripts/`, `DOCUMENTATION/` | Yes | Yes (usage granted for buyer ops) | Custom operational collateral |

---

## Category B — Third-Party Software Libraries (Owned by Upstream Authors; Never Sold as Seller Copyright)

- **Permissive OSS Runtime & Backend Stack:** Laravel, Sanctum, React, React Router, Three.js, React Three Fiber, Drei, Axios, Lucide React, WebGL-Constants (`MIT` / `ISC` / `BSD-3-Clause` / `Apache-2.0` / `0BSD`). Buyers receive full upstream OSS rights directly under those licenses.
- **Conditional Third-Party Commercial License (`gsap@3.15.1`):** Governed by Webflow/GreenSock Standard License (`https://gsap.com/standard-license`). Seller cannot alter or waive GreenSock's terms.

---

## Category C — Excluded Vite/React Template Artifacts (Zero Ownership Claim)

The following unused scaffold artifacts remain in the repository from initial Vite project creation and are **explicitly excluded** from any Seller IP warranty or assignment:

1. `frontend/public/favicon.svg` (Vite spark logo SVG)
2. `frontend/public/icons.svg` (Vite template icon sprite)
3. `frontend/src/assets/vite.svg` (Vite trademarked logo)
4. `frontend/src/assets/react.svg` (React trademarked atom logo)
5. `frontend/src/assets/hero.png` (Starter template graphic)

> **Buyer Advisory:** None of the 5 files in Category C are imported or rendered by the compiled AERVYN application. Clean buyer distribution packages may optionally exclude them or keep them flagged as excluded third-party starter artifacts.
