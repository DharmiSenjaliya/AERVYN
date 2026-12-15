# AERVYN: Game Development, Git Workflow & QA Guide

## 1. Repository & Branching Model
Keep `main` deployable at all times and develop changes on dedicated short-lived branches:

- `main`: Production-ready release branch.
  - **Recommended Branch Protection**:
    - Require pull request reviews (at least 1 reviewer) before merging.
    - Require status checks to pass (`npm run lint`, `npm run test:game`, `npm run build`, and `php artisan test` in isolated CI).
    - Disable force-pushes and branch deletion.
- `develop`: Integration branch collecting tested features before release to `main`.
- `feature/<scope>`: Feature work (e.g., `feature/epoch-puzzles`, `feature/boss-phase-2`).
- `bugfix/<scope>`: Bug fixes branched from `develop` or hotfix branches from `main` (e.g., `bugfix/bridge-collider-gap`).

### Commit Message Convention
Use clear, imperative, scoped commit messages:
- `feat(combat): add heavy cleave attack and sentinel armor break`
- `fix(physics): tighten slope anti-slide threshold on mountain ramp`
- `perf(rendering): enable instanced foliage LOD and PBR texture caching`
- `chore(tooling): add dev-only diagnostics and automated game checks`

---

## 2. Environment Separation & Secret Safety
- Only `.env.example` / `.env.production.example` templates are committed. Local `.env`, `frontend/dist/`, and `backend/vendor/` are gitignored.
- Never place backend secrets, database passwords, or private API keys inside `VITE_*` variables (they are inlined into client bundles).
- **Development vs. Production Diagnostics**:
  - The 3D Developer Debug Overlay (`F3`) and Rapier/AABB Physics Collider Wireframes (`F4`) are gated strictly behind `import.meta.env.DEV` and excluded from production bundles (`npm run build`).
  - Unexpected runtime WebGL/3D crashes are caught by `GameErrorBoundary` with player-safe recovery controls (`Retry 3D Engine` / `Return Home`) without exposing raw stack traces.

---

## 3. Repeatable Quality Checks
Run from `frontend/`:
- `npm run lint` — ESLint checks across React + Three.js modules.
- `npm run test:game` — Headless deterministic verification for Math3D, Rapier WASM physics, character locomotion, combat, puzzles, epoch time-travel, graphics quality presets, and debug store metrics.
- `npm run build` — Production Vite bundle build & chunk check.
- `npm run check` — Runs lint + game checks + production build sequentially.

Run from `backend/` (isolated test database only):
- `composer install` (if `vendor/` is missing or stale)
- `php artisan test` — Laravel feature & unit API test suite.
