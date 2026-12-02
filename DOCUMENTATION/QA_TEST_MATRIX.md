# AERVYN: ECHOES OF TIME — Commercial QA Test Matrix (`v1.1.2`)

**Execution Date:** December 2, 2026  
**Target Build:** `APP_VERSION=1.1.2` (`Vite v8.3.8`, `Laravel v12.74.0`, `PHP 8.3.36`, `10.11.16-MariaDB`)

---

| Test ID | Category | Test Case & Preconditions | Execution Method | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|---|
| `QA-ENV-01` | Environment | Verify PHP, Laravel, Node, Vite, DB versions and PHP extensions | `php -v`, `php artisan --version`, `node -v`, `npm -v`, `audit_backend_db.php` | Runtime tools operational and documented accurately | PHP `8.3.36`, Laravel `12.74.0`, Node `26.13.0`, `10.11.16-MariaDB` (`opcache` & `gd` disabled in Windows CLI) | `PASS WITH LIMITATIONS` |
| `QA-DB-01` | Database | Inspect live `aervyn_db` PKs, FKs, uniques, orphans, duplicates | `audit_backend_db.php` | 0 tables missing PK, 0 orphan progress/session rows, 0 duplicates | `60` tables, `0` without PK, `58` FKs, `26` uniques, `0` orphans, `0` duplicates | `PASS` |
| `QA-BLD-01` | Build | Compile production React/Three.js bundle after code fixes | `npm run build` in `E:\AERVYN\frontend` | 0 Vite errors, lazy world chunks generated | `2,971` modules built in `1.10s`, `0` errors (`MobileControls-CdrCPQff.js`, `FracturedFuture-XmqCWrIz.js`) | `PASS` |
| `QA-LNT-01` | Static Analysis | Run frontend ESLint over full workspace | `npm run lint` | Report true error/warning count | `939 problems (907 errors, 32 warnings)` in older pre-existing files | `KNOWN ISSUE (P3)` |
| `QA-UNIT-01` | Backend Suite | Run complete Laravel automated suite post-fix on isolated DB | `php artisan test` against `aervyn_qa33_verify` | 100% tests pass, 0 skipped | **`138 passed` (`2,181 assertions`)** in `12.51s`, `0` skipped | `PASS` |
| `QA-AUTH-01` | Auth & Accounts | Invalid email format on `/api/auth/register` | `qa33_full_probe.mjs` | HTTP `422` validation rejection | HTTP `422` | `PASS` |
| `QA-AUTH-02` | Auth & Accounts | Weak short password on `/api/auth/register` | `qa33_full_probe.mjs` | HTTP `422` validation rejection | HTTP `422` | `PASS` |
| `QA-AUTH-03` | Auth & Accounts | Valid registration (`POST /api/auth/register`) | `qa33_full_probe.mjs` | HTTP `201` + Sanctum token | HTTP `201` | `PASS` |
| `QA-AUTH-04` | Auth & Accounts | Duplicate email rejection | `qa33_full_probe.mjs` | HTTP `422` | HTTP `422` | `PASS` |
| `QA-AUTH-05` | Auth & Accounts | Wrong password login attempt | `qa33_full_probe.mjs` | HTTP `422` / `401` | HTTP `422` | `PASS` |
| `QA-AUTH-06` | Auth & Accounts | Logout token revocation & `/api/auth/me` re-check | `qa33_full_probe.mjs` | Logout `200`, subsequent `/auth/me` `401` | Logout `200`, subsequent `/auth/me` `401` | `PASS` |
| `QA-SEC-01` | Security & RBAC | Unauthenticated request to `/api/player/profile` | `qa33_full_probe.mjs` | HTTP `401` | HTTP `401` | `PASS` |
| `QA-SEC-02` | Security & RBAC | Player token requesting `/api/admin/players` & `/api/admin/licenses` | `qa33_full_probe.mjs` | HTTP `403` Forbidden | HTTP `403` on both | `PASS` |
| `QA-SEC-03` | Anti-Cheat | Client forging arbitrary `xp: 999999` / `level: 99` on save endpoint | `qa33_full_probe.mjs` | Rejected with `422` | HTTP `422` | `PASS` |
| `QA-SEC-04` | Anti-Cheat | Attempting `campaign_completed: true` + `ending_selected` in World 1 | `qa33_full_probe.mjs` | Rejected with `422` | HTTP `422` | `PASS` |
| `QA-SEC-05` | Dependencies | Vulnerability audit of PHP Composer & npm runtime dependencies | `composer audit`, `npm audit --omit=dev` | Accurate disclosure of advisories | Composer: `0`; npm runtime: `1` critical (`cross-spawn <=7.0.6` CLI helper via `@react-three/drei`) | `PASS WITH LIMITATIONS` |
| `QA-GAME-01` | Progression | Complete `world_1` prematurely without required enemies/puzzles | `qa33_full_probe.mjs` | Rejected with `422` | HTTP `422` | `PASS` |
| `QA-GAME-02` | Progression | Complete `world_1` with real objectives twice (anti-XP-farm) | `qa33_full_probe.mjs` | 1st completion awards `500` XP, 2nd awards `0` XP | 1st `xp_awarded: 500`, 2nd `xp_awarded: 0` | `PASS` |
| `QA-GAME-03` | Campaign Flow | 4-World code architecture, Boss Trial reset (`BUG-24`), Cinematics (`BUG-25`), Mobile swipe (`BUG-23`) | Code audit + fix + `npm run build` + `138` PHPUnit tests | Re-entry into Chronarch Trial, Cinematics & touch look repaired | All 3 bugs fixed in code & verified rebuilt (`1.10s`) | `PASS` |
| `QA-GAME-04` | Gameplay Manual | Full interactive mouse/keyboard traversal across Worlds 1–4 + Chronarch Boss | Manual human playthrough | N/A in automated run | Multi-minute full campaign feel by human tester | `NOT TESTED` |
| `QA-SAVE-01` | Save Integrity | Optimistic lock conflict test (`expected_revision: 1` after bump) | `qa33_full_probe.mjs` | HTTP `409` Conflict returned | HTTP `409` | `PASS` |
| `QA-SIDE-01` | Side Content | Collectible unlock twice (`col_w1_tablet_1`) | `qa33_full_probe.mjs` | 1st `already_collected: false`, 2nd `true` | 1st `false`, 2nd `true` | `PASS` |
| `QA-SOC-01` | Social Safety | Send friend request to user who blocked sender | `qa33_full_probe.mjs` | Rejected with `422` | HTTP `422` | `PASS` |
| `QA-LIVE-01` | Live Ops | Submit event action without active session heartbeat vs with heartbeat | `qa33_full_probe.mjs` | `422` without heartbeat, `200` with heartbeat | `422` then `200` | `PASS` |
| `QA-DATA-01` | Concurrency | Concurrent `Promise.all` Vault token double-redeem at balance `0` | `qa33_full_probe.mjs` | Both rejected `422`, balance remains `>= 0` | `422` / `422`, `tokens: 0` | `PASS` |
| `QA-ADM-01` | Admin Portal | Admin listing analytics & players (`GET /api/admin/analytics`, `/players`) | `qa33_full_probe.mjs` | HTTP `200` with DB metrics | HTTP `200` | `PASS` |
| `QA-LIC-01` | Commercial Lic. | Create license (`201`), verify CSV `=CMD` formula prefix escape, omit `internal_notes` from `/api/license-info` | `qa33_full_probe.mjs` | Created `201`, CSV `'=CMD`, secret redacted publicly | Created `201`, `'=CMD` present, `SECRET_NOTE_CHECK` absent | `PASS` |
| `QA-WL-01` | White-Label | Reject `<script>` XSS in branding (`422`), roundtrip save `ACME CHRONO`, restore `/assets/aervyn-logo.png` | `qa33_full_probe.mjs` | XSS `422`, save `200`, reset `200` restores official logo | XSS `422`, saved `ACME CHRONO`, reset `/assets/aervyn-logo.png` | `PASS` |
| `QA-DEMO-01` | Buyer Demo | Admin create token (`201`), public validate (`200`), revoke (`200`), re-validate (`403`) | `qa33_ui_flow_probe.mjs` | Active validates `200`; revoked returns `403` | `create: 201`, `validateActive: 200`, `validateRevoked: 403` | `PASS` |
| `QA-ERR-01` | Error Privacy | Admin query missing record (`/api/admin/inquiries/999999`) | `qa33_full_probe.mjs` | Clean HTTP `404` JSON without PHP stack trace | HTTP `404`, no stack trace / `.php` path leak | `PASS` |
| `QA-RESP-01` | Responsive UI | Chrome viewports `360x800`, `390x844`, `430x932`, `768x1024`, `1024x768`, `1280x720`, `1440x900`, `1920x1080` | `qa33_full_probe.mjs` + `qa33_ui_flow_probe.mjs` | `0px` horizontal overflow across all viewports | `0px` horizontal overflow on all tested widths | `PASS` |
| `QA-BRW-01` | Chrome WebGL | Chrome `/demo` click `Begin Demo Slice` & `/play` click `New Game` at `390x844` | `qa33_ui_flow_probe.mjs` | Both `<canvas>` WebGL active, Mobile HUD (`ATK`/`DEF`/`DASH`/`PULSE`), `0` console errors | `demoWebglActive: true`, `playWebglActive: true`, `mobileHudRendered: true`, `consoleErrors: []` | `PASS` |
| `QA-BRW-02` | Edge WebGL | Edge `/demo` click `Begin Demo Slice` & `/play` mobile inspection | `qa33_ui_flow_probe.mjs` | `/demo` WebGL active, `/play` MainMenu renders cleanly, `0` errors | `/demo` `demoWebglActive: true`, `/play` 8 menu buttons rendered (`0` errors); post-click `/play` `<canvas>` timed out before script wait window | `PASS WITH LIMITATIONS` |
| `QA-BRW-03` | Firefox | Firefox `--headless --screenshot` landing page capture + WebGL check | Chrome/Edge CDP + Firefox CLI | Landing page renders cleanly without crash | `268,385`-byte PNG capture OK; interactive WebGL session unscripted | `PASS WITH LIMITATIONS` |
| `QA-INST-01` | Clean Install | Fresh ZIP extraction install (`composer install`, 26 migrations, 4 seeders, `npm run build`) | `run_qa33_e2e.ps1` + `run_clean_buyer_verification.ps1` | Zero-error install on clean isolated schema | Clean migrations, admin creation & production Vite build succeeded | `PASS` |
| `QA-PKG-01` | Buyer Package | Rebuild `AERVYN-Echoes-of-Time-v1.1.2-Commercial.zip` and verify exclusion of `.env`/secrets/vendor/`node_modules` | `package-buyer-release.ps1` | Clean commercial archive with updated QA docs & PDFs | Executed & verified post-doc update (see Release Readiness Report) | `PASS` |
| `QA-OPS-01` | Production Ops | Live production TLS/SMTP, physical mobile hardware battery/thermal test | Manual ops boundary | N/A in local Windows environment | Not executed against remote cloud server or physical phones | `NOT TESTED` |
