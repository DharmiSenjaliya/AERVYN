# AERVYN: ECHOES OF TIME — Buyer Acceptance Test (BAT) Protocol

**Product:** **AERVYN: ECHOES OF TIME (`v1.1.2`)**  
**Tagline:** *CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.*  
**Audit Date:** December 2, 2026  

---

## 1. Purpose
This Buyer Acceptance Test (BAT) verifies that a studio, publisher, or individual acquirer can **evaluate**, **install cleanly from source**, **demo privately**, **rebrand safely**, **administer players & live operations**, **verify licensing ownership**, and **play the WebGL 3D experience** without requiring hidden developer intervention.

---

## 2. Buyer Acceptance Matrix

| BAT ID | Buyer Journey Step | Verification Performed | Observed Evidence | BAT Result |
|---|---|---|---|---|
| **BAT-01** | **Public Storefront & Brand Integrity** | Verified official logo `/assets/aervyn-logo.png`, game title, tagline, and public landing/product routes | `logoValid: true`, `0px` horizontal overflow (`360px`–`1920px`), `0` console errors | **ACCEPTED** |
| **BAT-02** | **Isolated Buyer Demo Room (`/demo`, `/buyer-demo`)** | Tested Admin token generation (`201`), token validation (`200`), 3D `<canvas>` launch, and instant revocation (`403`) | `demoCanvasFound: true`, `demoWebglActive: true` in Chrome & Edge; revoked token rejected with `403` | **ACCEPTED** |
| **BAT-03** | **Clean Source-to-Build Installation** | Extracted `AERVYN-Echoes-of-Time-v1.1.2-Commercial.zip` without copying `.env`, `vendor/`, or `node_modules` | `composer install`, `26/26` migrations, `4` seeders, `php artisan aervyn:create-admin`, and `npm run build` (`2,971` modules, `1.10s`) all succeeded cleanly | **ACCEPTED** |
| **BAT-04** | **Full Campaign 3D Runtime & Controls (`/play`)** | Launched `/play`, inspected desktop & `390x844` mobile HUD, fixed touch look (`BUG-23`), Chronarch Trial reset (`BUG-24`), and Cinematic Vault (`BUG-25`) | Chrome mounted active `/play` WebGL `<canvas>` + Mobile HUD (`ATK`, `DEF`, `DASH`, `PULSE`); `0` console errors | **ACCEPTED (Manual 4-world human playthrough recommended on buyer target device)** |
| **BAT-05** | **Save Persistence & Multi-Ending Architecture** | Tested 3 manual slots + Slot 4 NG+, optimistic revision (`409`), repeat-XP lock (`0` XP on replay), and dual endings validation | Backend `ReleaseCandidateQATest` + `qa33_full_probe.mjs` verified `409` conflict guard & `xp_awarded: 0` on repeat | **ACCEPTED** |
| **BAT-06** | **White-Label Rebranding & Official Reset** | Saved custom white-label brand (`ACME CHRONO`), blocked XSS `<script>` injection (`422`), then executed reset | XSS blocked `422`; white-label updated & cleanly restored `/assets/aervyn-logo.png` | **ACCEPTED** |
| **BAT-07** | **Commercial Licensing Registry & Legal Handover** | Verified `commercial_licenses` CRUD (`201`), CSV export formula sanitization (`'=CMD`), public redaction, and `.docx`/PDF handover pack | Included `AERVYN_COMMERCIAL_AGREEMENT_TEMPLATE.docx`, 15 PDFs (12 handover + 3 QA), and `THIRD_PARTY_ASSET_LICENSE_AUDIT.md` | **ACCEPTED (Counsel review of GSAP & contract draft recommended)** |
| **BAT-08** | **Database Backup & Recovery Readiness** | Audited `60` schema tables, FK/PK integrity, and `backup-db`/`restore-db` scripts | `0` missing PKs, `58` FKs, `0` orphan rows; verified backup scripts in `scripts/` | **ACCEPTED** |

---

## 3. Buyer Sign-Off Notes
- All administrative portals (`/admin/*`), private player portals (`/player/*`), and API endpoints fail closed on unauthenticated (`401`) or unauthorized (`403`) access.
- `AERVYN` contains zero loot boxes, zero randomized paid gambling mechanics, and zero fabricated telemetry numbers.
- Buyers intending to deploy for commercial production must review **Section 2 & 3 of `KNOWN_ISSUES.md`** (Linux PHP-FPM/OPcache + MySQL 8.0 target configuration, GSAP Standard license review, and `cross-spawn` CLI notice).
