# AERVYN: ECHOES OF TIME — Security QA & Hardening Report

**Release Candidate:** `1.0.0-rc.1`  
**Execution Date:** December 1, 2026

---

## 1. Security Verification Matrix

| Control Area | Verification Method | Verified Behavior | Status |
|---|---|---|---|
| **Authentication & Account Status** | `AuthController`, `ReleaseCandidateQATest`, `ProductionInfrastructureTest` | Disabled (`is_active=false`) players/admins and banned users (`is_banned=true`) are rejected with `403`. Failed logins, blocked accounts, and admin sign-in/out emit sanitized `security` channel logs (no passwords/tokens). | PASS |
| **Client & Server Admin Isolation** | `AppRoutes.jsx` (`AdminRoute`), `AdminMiddleware`, live Chrome test | Fixed P0 missing client redirect in `AppRoutes.jsx`; verified server returns `401` (unauth) and `403` (player) on `/api/admin/*`, and client redirects to `/admin/login`. | PASS |
| **Player Data & Save IDOR Isolation** | `GameController`, `PlayerProfileController`, `ReleaseCandidateQATest` | All saves/reads scope strictly to `$request->user()->id`; spoofing `user_id` in `POST /api/game/save` is ignored and cannot touch other players' records. | PASS |
| **Progression & Reward Anti-Exploit** | `GameController::completeWorld`, `SideContentController`, `ReleaseCandidateQATest` | Step gates (`current_step < min_step` -> `422`), duplicate world completion XP blocked (`xp_awarded = 0`), duplicate collectible/secret/achievement claims blocked, invalid `world_id`/`save_slot`/`ending_selected`/negative playtime rejected (`422`). | PASS |
| **Buyer Demo & CRM Data Separation** | `BuyerInquiryTest`, `BuyerDemoAccessTest`, `ReleaseCandidateQATest` | Public `/demo` & `/buyer-demo` cannot access player saves, admin operations monitor, or buyer inquiries (`401`/`403`). Honeypot trap blocks automated inquiry spam. | PASS |
| **Upload Hardening** | `AdminMediaController`, `AdminWorldController`, `AdminBrandingController`, `.htaccess`, `nginx/aervyn.conf` | Server-side MIME/extension validation + `basename()` path sanitization + `.php`/script execution explicitly denied in `public/uploads/.htaccess` and Nginx template. | PASS |
| **Rate Limiting & Standardized Errors** | `AppServiceProvider`, `bootstrap/app.php`, live `/api/health` | `auth` limiter (`10/min/IP`) & `api` limiter (`120/min`); `/api/*` errors normalize cleanly (`{ success: false, message, errors }`) without stack traces when `APP_DEBUG=false`. | PASS |

## 2. Dependency Vulnerability Audit
- **Backend (`composer audit`):** `No security vulnerability advisories found.` (`0` issues)
- **Frontend (`npm audit --omit=dev`):** `1` transitive advisory (`cross-spawn` `7.0.0–7.0.6` via `@react-three/drei -> cross-env`; not executed inside compiled static browser JS output). Recommend upgrading upstream `@react-three/drei` or applying `npm audit fix` when appropriate.
