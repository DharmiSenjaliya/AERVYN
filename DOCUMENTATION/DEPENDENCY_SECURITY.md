# AERVYN: ECHOES OF TIME — Dependency Security Audit (`v1.1.2`)

**Audit Date:** December 1, 2026

---

## Backend (`composer audit --no-interaction`)
- **Command Result:** `No security vulnerability advisories found.` (`0` known advisories across PHP/Laravel 12/Sanctum vendor packages).

## Frontend (`npm audit --json`)
- **Total Packages Scanned:** `262` (`100` prod, `163` dev, `34` optional)
- **Reported Advisories:** `1` (`critical`): `cross-spawn` (`7.0.0 - 7.0.6`, [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) — Windows batch command injection).
- **Dependency Impact Assessment (`npm ls cross-spawn`):**
  - Pulled transitively by `eslint@10.15.0` (development static linter) and `@react-three/drei@10.7.9 -> cross-env@7.0.3` (CLI script wrapper).
  - **Runtime Exposure:** `cross-spawn` runs only during Node.js developer tooling/CLI execution on Windows if untrusted arguments are passed to batch files; it is **not** shipped inside the browser WebGL/React production bundle (`frontend/dist/`).
  - **Decision:** Preserved `@react-three/drei@10.7.9` cleanly rather than blindly forcing major Three.js dependency bumps that risk R187 compatibility, while keeping this documented as a known dev-toolchain advisory until upstream `@react-three/drei` / `eslint` patch releases land.
