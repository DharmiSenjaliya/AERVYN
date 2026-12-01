# AERVYN: ECHOES OF TIME — Security Architecture (`v1.1.2`)

**Security Audit Date:** December 1, 2026 | **Version:** `1.1.2`

---

## Core Trust Boundaries
1. **Untrusted Client Principle:** The React SPA (`frontend/`) handles 3D rendering, audio, and local controls, while Laravel 12 (`backend/`) serves as the single authority for authentication, role checks, XP/level grants, world completion rewards, inventory sanitization, achievements, Chrono Token currency balances, Event Shop purchases, leaderboards, and admin mutations.
2. **Authentication & Token Guard (`Sanctum`):** Bearer token authentication backed by Laravel Sanctum (`guard: ['web']`), 24-hour configurable expiration (`SANCTUM_TOKEN_EXPIRATION=1440`), active/banned account checks (`is_active`, `is_banned`), and previous-token revocation on login/logout.
3. **Role & Privilege Isolation:** Admin routes require `auth:sanctum` + `AdminMiddleware` (verifying authenticated user, `isAdmin()`, `!is_banned`, and `is_active`). Frontend route guards assist navigation UX only and are never relied on for access control.
4. **Data Protection & Secret Safety:** `User::$hidden` strips `password` and `remember_token`; security logs hash attempted login emails (`email_sha256`); error handlers suppress stack traces when `APP_DEBUG=false`.
5. **Security Headers (`SecurityHeadersMiddleware`):** Applies `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, API `Content-Security-Policy`, and HTTPS `Strict-Transport-Security`.

## Documented Client Token Tradeoff
The current SPA stores the Sanctum personal access token in `localStorage` (`aervyn_token`) for stateless Bearer API calls. To mitigate XSS impact on `localStorage`, the frontend enforces React's default escaping across all user-generated content, avoids `dangerouslySetInnerHTML`, `eval()`, and `.innerHTML` (`0` sinks verified), restricts upload MIME types cleanly (no SVG uploads), and enforces 24h backend token TTL.
