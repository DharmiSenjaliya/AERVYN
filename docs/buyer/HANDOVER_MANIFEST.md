# AERVYN: ECHOES OF TIME — Commercial Buyer Handover Manifest

**Product:** AERVYN: ECHOES OF TIME  
**Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
**Release Version:** `1.1.2` (Commercial Core) + `1.2.0-framework` (Expansion Architecture)  
**Delivery Date:** December 3, 2026  
**Official Brand Asset:** `frontend/public/assets/aervyn-logo.png`  

---

## 1. Handover Package Contents

The clean buyer archive (`AERVYN-Echoes-of-Time-v1.1.2-Commercial.zip`, extracted root `AERVYN-ECHOES-OF-TIME-v1.1.2/`) excludes `.git/`, `.env`, secrets, `vendor/`, `node_modules/`, build `dist/`, debug logs, and real database dumps.

| Directory / File | Contents Included |
|---|---|
| `backend/` | Complete Laravel 12 API source (`261` routes), `27` incremental migrations (`68` tables), seeders (`AchievementSeeder`, `SideMissionsAndCollectiblesSeeder`, `ExpansionFrameworkSeeder`), Eloquent models, PHPUnit `tests/` (`143` automated tests), and clean `.env.example`. |
| `frontend/` | Complete React 19 + Vite 8 + Three.js (`^0.187.0`) / React Three Fiber / Drei / GSAP (`^3.15.1`) source, 4 campaign worlds, Boss Chronarch encounter, `/buyer-demo`, `/demo`, `/presentation`, `/brochure`, Player Portal, Social Hub, 23 Admin modules, official logo & real screenshots in `public/assets/`, and `.env.example` / `.env.production.example`. |
| `docs/` | `FINAL_DELIVERY_READINESS.md`, `FINAL_COMMERCIAL_STATUS.md`, `FINAL_FIX_MATRIX.md`, `FINAL_RELEASE_BLOCKER_REPORT.md`, `DATABASE_SETUP.md`, `RELEASE_MANIFEST.md`, and the 21-document buyer guide suite (`docs/buyer/`) + `HANDOVER_MANIFEST.md` + `CHECKSUMS.txt`. |
| `DOCUMENTATION/` | Master technical documentation library, `KNOWN_ISSUES.md`, `TECHNICAL_DEBT.md`, `DEPENDENCY_LICENSE_MANIFEST.md`, buyer PDF manuals (`buyer-handover-pdfs/`), and editable commercial contract draft (`contracts/AERVYN_COMMERCIAL_AGREEMENT_TEMPLATE.docx`). |
| `deployment/` | Production web-server templates (Nginx / Apache SSL hardening configs). |
| `scripts/` | Portable packaging script (`package-buyer-release.ps1`), installation helpers, and backup/restore utilities. |
| Root Metadata | `README.md`, `CHANGELOG.md`, `RELEASE_MANIFEST.md`, `RELEASE_MANIFEST.json`, `AERVYN_RELEASE_MANIFEST.json`, `LICENSE-INFO.md`, `HANDOVER_MANIFEST.md`, `.gitignore`. |

---

## 2. Security, Licenses & Known Limitations

- **Zero Hardcoded Secrets:** Verified clean (`0` `.env`, `.key`, `.pem`, `.sqlite`, or credential hits in release package scans).
- **Licensing Boundary:** Original AERVYN code and procedural 3D/Web Audio generators are seller-authored. Third-party open-source packages remain governed by their respective licenses (see `docs/buyer/THIRD_PARTY_ASSET_LICENSES.md`). **Important:** `gsap` (`^3.15.1`) uses the Webflow/GSAP Standard License (`NEEDS VERIFICATION` by buyer legal counsel prior to commercialization). *Final rights and licensing terms are defined by the signed commercial agreement.*
- **Known Limitations:**
  - `932` legacy ESLint diagnostics (`900` errors, `32` warnings) exist in untouched older frontend files (`npm run build` succeeds with `0` errors across `2,975` modules).
  - Local validation ran against `10.11.16-MariaDB`, desktop Chrome/Edge WebGL (`360px`–`1920px`), and local PHP `php artisan serve` / Vite preview; live MySQL 8.0 staging, cloud Nginx/PHP-FPM + TLS VPS deployment, external SMTP delivery, Firefox/Safari WebGL, physical mobile thermal/FPS, multi-hour full human playthrough, and third-party penetration testing are marked `NOT TESTED`.

---

## 3. Support & Acceptance

- **Commercial Support Scope:** Post-delivery setup guidance, contractually scoped onboarding, and optional maintenance SLAs are defined solely in the executed commercial agreement (`docs/buyer/MAINTENANCE_GUIDE.md` & `docs/buyer/INCIDENT_RESPONSE.md`).
- **Verification & Acceptance Protocol:** Follow `docs/buyer/INSTALLATION_GUIDE.md` and record buyer sign-off using `docs/buyer/BUYER_ACCEPTANCE_CHECKLIST.md` (`ACCEPTED` / `ACCEPTED WITH DOCUMENTED LIMITATIONS` / `NOT ACCEPTED`).
- **Cryptographic Verification:** Compare SHA-256 file hashes against `docs/buyer/CHECKSUMS.txt` (generated at packaging time).
