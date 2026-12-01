# AERVYN: ECHOES OF TIME — PRODUCTION READINESS & SECURITY CHECKLIST (PROMPT 21)

## 1. Security Configuration Audit

| Control | Current Codebase Status | Deployment Action Required |
| :--- | :--- | :--- |
| **`APP_DEBUG` & `APP_ENV`** | `.env.example` enforces `APP_ENV=production` & `APP_DEBUG=false`. Local dev `.env` uses `APP_ENV=local` / `APP_DEBUG=true`. | Set `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=error` on live server. |
| **`APP_KEY` & DB Secrets** | Never committed in git; `.env` excluded. | Run `php artisan key:generate` and configure strong MySQL credentials on production host. |
| **CORS (`config/cors.php`)** | Explicit `allowed_origins` list; `supports_credentials = true`. | Set `FRONTEND_URL` in `.env` to exact production HTTPS origin. |
| **Authentication (Sanctum + Admin Guard)** | All `/api/game/*`, `/api/player/*`, `/api/social/*` require `auth:sanctum`. All `/api/admin/*` routes enforce `admin` middleware + `is_active` check. | Verified by `AdminApiTest`, `GameApiTest`, and `SideContentAndReplayabilityTest`. |
| **Buyer Demo Isolation** | `/demo` executes in memory without mutating player saves; `/api/buyer-demo/validate-token` enforces expiration, max access count, and revocation. | Verified by `BuyerDemoAccessTest`. |
| **Inquiry Spam & Rate Limiting** | Public `/auth/*`, `/feedback`, `/inquiries`, and `/buyer-demo/validate-token` throttled at `10/min/IP`; `BuyerInquiryController` checks `_hp_trap` honeypot + `strip_tags` sanitization. | Verified by `BuyerInquiryTest`. |
| **Backend Dependency Vulnerabilities** | `composer audit --no-interaction` | **0 security vulnerability advisories found.** |
| **Frontend Dependency Vulnerabilities** | `npm audit --audit-level=moderate` | 1 transitive dev-dependency advisory (`cross-spawn`); 0 runtime browser bundle exposure. |

---

## 2. Database Safety & Handover Readiness
- Strictly additive migrations verified (`php artisan migrate --force` preserves all existing player progress, worlds, and leads).
- **Important:** Never execute `php artisan migrate:fresh` against an active buyer or player database.
