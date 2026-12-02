# AERVYN: ECHOES OF TIME — Known Issues, Disclosures & Boundaries (`v1.1.2`)

**Release Version:** `1.1.2`  
**Audit Date:** December 2, 2026  

---

## 1. Non-Blocking Code & Dependency Disclosures (`P3`)

1. **Legacy ESLint Errors in Unmodified Modules (`BUG-16`):**
   - `npm run lint` (`eslint .`) currently reports **`939 problems` (`907 errors`, `32 warnings`)** concentrated in pre-existing files (`AdminDashboardPage.jsx`, `LandingPage.jsx`, `World1`–`World4` R3F modules, `eslint` v10 strict `react-hooks/set-state-in-effect` and `no-unused-vars`).
   - **Impact:** Does not affect `vite build` (`2,971` modules built in `1.10s`, `0` errors) or runtime execution, and modified QA modules maintain clean compile checks. Recommended as post-handover code hygiene.

2. **Transitive `npm audit --omit=dev` Critical Advisory (`cross-spawn <=7.0.6`):**
   - `npm audit --omit=dev` reports **1 critical advisory** (`GHSA-ghv9-86vm-4v8m`, ReDoS vulnerability in `cross-spawn 7.0.0–7.0.6`), pulled transitively by `@react-three/drei`.
   - **Impact:** `cross-spawn` is a Node.js child-process spawning helper and is **never invoked or shipped as an active executable inside the compiled browser SPA (`frontend/dist/`)**. `composer audit` reports **`0` vulnerabilities**.

---

## 2. Environment, Database & Licensing Disclosures (`BUG-26`)

3. **Local XAMPP MariaDB `10.11.16` vs Production MySQL `8.0+` Target (`BUG-26`):**
   - Local Windows QA verification ran against **`10.11.16-MariaDB`** (`127.0.0.1:3306`), whereas several earlier handover and deployment guides referenced `MySQL 8.0`.
   - **Impact:** All `26` Laravel migrations use standard schema builder syntax compatible with both MariaDB 10.11+ and MySQL 8.0+. Buyers deploying onto MySQL 8.0+ or MariaDB 10.11+ should follow `PRODUCTION_DEPLOYMENT_GUIDE.md`.

4. **Windows CLI PHP Extensions (`opcache` & `gd`):**
   - Local Windows CLI PHP `8.3.36` does not have `Zend OPcache` or `gd` enabled.
   - **Impact:** White-label logo uploads use standard PHP `getimagesize()`, avoiding a hard `gd` requirement. For production deployments, **enabling `Zend OPcache` under PHP-FPM** is strongly recommended for PHP latency.

5. **GSAP Standard License Review (`DEPENDENCY_LICENSE_MANIFEST.md`):**
   - `gsap` is licensed under the Webflow/GSAP Standard "No Charge" License (separate from MIT/Apache packages). Commercial buyers distributing custom paid software or SaaS portals must have legal counsel confirm license eligibility for their exact commercialization model.

---

## 3. Browser Timing & Explicit `NOT TESTED` Scope

6. **Microsoft Edge Automated `/play` Transition Timing (`QA-BRW-02`):**
   - In `qa33_ui_flow_probe.mjs`, Edge cleanly rendered `/demo` WebGL `<canvas>` (`0` errors) and rendered `/play` `MainMenuScene` (`8` menu buttons, `0px` mobile overflow, `0` console errors), whereas post-click World 1 `<canvas>` mount did not resolve within the single-pass `3.5s + 1.5s` automated wait window (succeeded cleanly in Chrome under identical build).
   - **Recommendation:** Verify Edge cold-start lazy chunk timing interactively on target hardware.

7. **Explicitly `NOT TESTED` Items (Do Not Extrapolate):**
   - **Physical Mobile Devices:** Battery usage, thermal throttling, iOS Safari WebGL context pressure, and physical finger ergonomics were not tested (desktop Chrome/Edge touch emulation only).
   - **Production Infrastructure:** Live HTTPS TLS certificates, real external SMTP (`MAIL_MAILER=log` used locally), Redis queues, and Nginx + multi-worker PHP-FPM scaling under external internet traffic were not executed.
   - **Firefox Interactive WebGL Gameplay:** Verified landing page headless screenshot (`268,385` bytes); interactive 3D WebGL controls in Firefox require manual or GeckoDriver verification.
   - **Full Human Multi-Hour Playthrough:** All 4 worlds, enemies, puzzles, combat, Chronarch boss, collectibles, and dual endings were audited at the source/controller/build/unit level and live WebGL scene mount, not via a continuous multi-minute human mouse/keyboard playthrough.
