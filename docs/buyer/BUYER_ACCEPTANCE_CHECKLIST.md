# AERVYN: ECHOES OF TIME — Commercial Buyer Acceptance Checklist

**Verification Date:** December 3, 2026  
**Baseline:** Clean-extracted buyer archive `AERVYN-Echoes-of-Time-v1.1.2-Commercial.zip` + Isolated Clean DB Verification  
**Status Legend:** `PASS` | `FAIL` | `NOT TESTED` | `NOT APPLICABLE`

| Category | Check Item | Observed Result | Status |
|---|---|---|---|
| **Installation** | Clean zero-secret ZIP extracts cleanly (`composer install --no-dev`, 27 migrations, `npm install && npm run build`) | Isolated clean-ZIP install, SHA-256 `CHECKSUMS.txt` & smoke verified (`0` secrets, `0` personal paths) | **PASS** |
| **Database** | `aervyn_db` schema integrity & incremental migrations (`27/27 [Ran]`, `68` tables, `0` orphans/PK-less) | Verified via `audit_backend_db.php` on `10.11.16-MariaDB` | **PASS** |
| **Backend** | `GET /api/health` (`200`), `php artisan test` (`143 passed, 1,765 assertions` in `12.25s`), `261` API routes | Zero test failures or skipped tests | **PASS** |
| **Frontend** | Production Vite bundle (`npm run build`: `2,975` modules in `967ms`, `0` errors), official logo intact | Verified `dist/` build & `/assets/aervyn-logo.png` | **PASS** |
| **Authentication** | Registration (`201`), validation (`422`), login/logout token revocation (`401`), guest route guards | Verified in Chrome, Edge & PHPUnit | **PASS** |
| **Admin** | Non-admin blocked (`403`), `/admin/expansions`, licensing CRUD + CSV sanitization, Lead CRM, Analytics | Verified via PHPUnit & Chrome CDP | **PASS** |
| **Player** | Dashboard, Launcher, Profile, Achievements, Leaderboards, Live Ops Token Vault, Social Privacy, Expansions Hub | Verified via PHPUnit & Chrome CDP | **PASS** |
| **Gameplay & Campaign** | 4-World campaign scenes lazy chunks, Chronarch Boss Trials (`BUG-24`), Cinematics (`BUG-25`), Ending A & Ending B | Verified in code/PHPUnit & Chrome/Edge `/play` WebGL `<canvas>` mount | **PASS** *(Full human 4-world multi-hour playthrough: `NOT TESTED`)* |
| **Save / Load** | Slots `1–4` persistence, NG+ Slot `4` Story isolation (`FIX-01`), `409` optimistic revision conflict, repeat-XP lock | Verified in `ReleaseCandidateQATest` & `StoryAndDialogueTest` | **PASS** |
| **Mobile** | Desktop-emulated touch HUD (`ATK`/`DEF`/`DASH`/`PULSE`), swipe look (`BUG-23`), `0px` overflow `360px`–`1920px` | Chrome (`8` widths) & Edge (`390x844`) `0px` overflow | **PASS** *(Physical phone battery/thermals: `NOT TESTED`)* |
| **Security** | `0` hardcoded secrets, `0` npm/composer vulnerabilities (`cross-spawn` patched), RBAC, IDOR, XSS, ending-flag guard (`FIX-02`) | Audited (cannot claim "100% secure") | **PASS WITH LIMITATIONS** |
| **Performance** | `967ms` Vite build, lazy chunk split (`67.15 kB` entry, `vendor-three` `922.69 kB`), `SceneLifecycleController` GPU cleanup | Local measurements verified; cloud PHP-FPM / live phone FPS: `NOT TESTED` | **PASS WITH LIMITATIONS** |
| **Buyer Demo** | `/demo` & `/buyer-demo` token create (`201`), validate (`200`), revoke (`403`), `/demo` WebGL active in Chrome & Edge | Verified live | **PASS** |
| **White-Label** | Custom branding save, XSS `<script>` upload block (`422`), full reset to `/assets/aervyn-logo.png` | Verified live (`BrandingAndFeatureFlagsTest` & CDP) | **PASS** |
| **Documentation** | `DOCUMENTATION/` + `docs/buyer/` synced, accurate manifests, `KNOWN_ISSUES.md`, `TECHNICAL_DEBT.md`, PDFs + `.docx` contract | Verified consistent | **PASS** |
| **Licensing** | Clean manifest separating proprietary assets vs `MIT`/`ISC`/`BSD` libraries vs GSAP Standard license review (`KI-05`) | Documented honestly (`Needs buyer counsel review on GSAP & DOCX`) | **PASS WITH LIMITATIONS** |
| **Backup / Restore** | Backup & restore scripts verified in `scripts/` + non-destructive restore drill executed | Verified locally (`mysqldump`/restore) | **PASS** |
| **Live Production Cloud** | Live HTTPS TLS termination, real SMTP email delivery, Nginx/PHP-FPM OPcache scaling, interactive Firefox GeckoDriver WebGL | Local environment scope limit | **NOT TESTED** |

---

## Buyer Acceptance Sign-Off

Select final **Buyer Acceptance Status** upon completion of staging verification:

- [ ] **ACCEPTED** — All contracted deliverables received and production checks passed without open conditions.
- [ ] **ACCEPTED WITH DOCUMENTED LIMITATIONS** — Source, database, demos, and documentation accepted; documented limitations (ESLint legacy backlog, GSAP legal review, and buyer cloud VPS / MySQL 8.0 / SMTP verification) acknowledged.
- [ ] **NOT ACCEPTED** — Blocking issue recorded in buyer acceptance notes.

| Role | Name & Organization | Signature | Date |
|---|---|---|---|
| **Buyer Technical Lead** | | | |
| **Buyer Authorized Signatory** | | | |
| **Seller Handover Representative** | | | |
