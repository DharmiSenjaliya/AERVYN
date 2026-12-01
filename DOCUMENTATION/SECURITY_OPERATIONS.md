# AERVYN: ECHOES OF TIME — Security Operations & Hardening Guide

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Authentication, Role & Session Controls

- **Sanctum Bearer Authentication:** Protected player, social, game, and admin API routes require valid `auth:sanctum` tokens. Previous tokens are revoked upon fresh login (`AuthController::login`).
- **Account Status Enforcement:**
  - `is_banned = true` -> blocked at `AuthController::login` and `AdminMiddleware` (`403 Forbidden`).
  - `is_active = false` -> blocked at `AuthController::login` and `AdminMiddleware` (`403 Forbidden`).
- **Admin Privilege Isolation:** All `/api/admin/*` routes enforce `AdminMiddleware` (checking `isAdmin()`, `!is_banned`, and `is_active`).
- **Security Audit Trail:** Failed logins (using SHA-256 email hash, never raw passwords or tokens), blocked login attempts, and admin sign-in/sign-out events log to `Log::channel('security')` (`storage/logs/security-*.log`) and `admin_activity_logs`.

---

## 2. Rate Limiting & Spam Protections (`AppServiceProvider.php`)

- **General API Limiter (`api`):** `120` requests per minute per authenticated user ID or IP.
- **Public Auth / Feedback / Inquiry Limiter (`auth`):** `10` requests per minute per IP covering `/api/auth/login`, `/api/auth/register`, `/api/feedback`, `/api/inquiries`, and `/api/buyer-demo/validate-token`.
- **Honeypot Defense:** Commercial buyer inquiry submission validates hidden `_hp_trap` field against automated bot submissions (`BuyerInquiryController`).

---

## 3. Player Data Isolation & Anti-Cheat Integrity

- **No IDOR Exposure:** Game state (`GET /api/game/state`, `POST /api/game/save`), player dashboard, profile, inventory, and achievements strictly scope queries to `$request->user()->id` — no client-supplied `user_id` override is trusted on writes.
- **Server-Side World & Completion Validation:** Story step bounds, replayability weighted mastery formulas, achievement claims, and social challenge score rules are validated server-side.

---

## 4. Upload & Web Server Hardening

- **MIME & Size Validation:**
  - `AdminMediaController`: validates `image|mimes:jpeg,png,webp|max:2048` and strips path segments via `basename()` while protecting official `aervyn-logo*` assets from deletion.
  - `AdminWorldController`: validates `image|mimes:jpeg,png,jpg,webp|max:2048`.
  - `AdminBrandingController`: validates `logo` (`png,jpg,jpeg,webp,svg|max:2048`) and `favicon` (`png,ico,svg|max:1024`).
- **Script Execution Prevention in Uploads:**
  - Apache: `backend/public/uploads/.htaccess` explicitly denies `.php`, `.phtml`, `.phar`, `.pl`, `.py`, `.sh`, `.cgi` execution and disables `php_flag engine`.
  - Nginx: `deployment/nginx/aervyn.conf` enforces `location ~* ^/uploads/.*\.(php|php[0-9]|phtml|phar|pl|py|sh|cgi)$ { deny all; return 403; }`.
- **Security Headers & CORS:**
  - `config/cors.php` uses `CORS_ALLOWED_ORIGINS` (strict allow-list instead of wildcard when credentials are enabled).
  - Production Nginx/Apache templates configure `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and TLS 1.2/1.3.

---

## 5. Known Vulnerability & Audit Notes

- `composer audit` (executed December 1, 2026): **0 advisories** across PHP packages.
- `npm audit --omit=dev` (executed December 1, 2026): reports 1 transitive advisory (`cross-spawn` `<=7.0.6`, Windows batch-spawning injection via `@react-three/drei -> cross-env` / dev tooling). Static browser runtime bundles (`frontend/dist/`) do not invoke `cross-spawn` at client runtime, and `npm audit fix` / upstream `@react-three/drei` bump should be applied when convenient.
