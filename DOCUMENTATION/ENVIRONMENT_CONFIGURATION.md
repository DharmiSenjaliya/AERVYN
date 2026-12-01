# AERVYN: ECHOES OF TIME — Environment Configuration Reference

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Environment Separation Principles

- Development, Staging, and Production maintain strictly isolated `.env` files.
- Secret values (`APP_KEY`, `DB_PASSWORD`, `MAIL_PASSWORD`) exist **only** on the target server in `backend/.env` and are excluded via root `.gitignore`.
- Frontend `VITE_*` variables are bundled statically into client JavaScript at build time (`npm run build`). **Never store secrets in `frontend/.env*`.**

---

## 2. Backend Environment Variables (`backend/.env.example`)

| Variable | Dev Default / Example | Production Expectation | Purpose |
|---|---|---|---|
| `APP_NAME` | `"AERVYN: ECHOES OF TIME"` | `"AERVYN: ECHOES OF TIME"` | Official application name returned in `/api/health` |
| `APP_VERSION` | `1.0.0` | `1.0.0` | Single backend version source (`config('app.version')`) |
| `APP_ENV` | `local` | `production` | Controls runtime environment behavior |
| `APP_DEBUG` | `true` (dev only) | `false` (**required**) | Hides stack traces & exception internals in API JSON responses |
| `APP_KEY` | Generated | Unique 256-bit key | Encryption & token signing (`php artisan key:generate`) |
| `APP_URL` | `http://127.0.0.1:8000` | `https://your-production-domain.com` | Backend base URL |
| `FRONTEND_URL` | `http://localhost:5173` | `https://your-production-domain.com` | Primary frontend origin allowed by `config/cors.php` |
| `LOG_CHANNEL` | `daily` | `daily` | Rotates daily logs in `backend/storage/logs/` |
| `LOG_LEVEL` | `debug` | `warning` or `error` | Prevents noisy production log bloat |
| `LOG_DAILY_DAYS` | `14` | `14` | Retention days for `laravel-*.log` |
| `LOG_SECURITY_DAYS` | `30` | `30` | Retention days for `security-*.log` channel |
| `DB_CONNECTION` | `mysql` | `mysql` | Relational driver |
| `DB_HOST` | `127.0.0.1` | Private DB host / `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | `3306` | MySQL port |
| `DB_DATABASE` | `aervyn_db` | `aervyn_prod_db` | Target schema |
| `DB_USERNAME` | `root` (local only) | Dedicated least-privilege DB user | MySQL user |
| `DB_PASSWORD` | *(local)* | Strong rotated secret | MySQL password |
| `SESSION_DRIVER` | `database` | `database` | Persistent session storage |
| `SESSION_SECURE_COOKIE` | `false` | `true` | Enforce HTTPS cookie transport |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,127.0.0.1:5173` | `your-production-domain.com` | Allowed Sanctum domains |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | `https://your-production-domain.com` | Strict CORS allow-list (`config/cors.php`) |
| `CACHE_STORE` | `database` | `database` or `redis` | Powers public CMS/branding caching & throttling |
| `QUEUE_CONNECTION` | `database` | `database` or `redis` | Job queue backend |
| `MAIL_MAILER` | `log` | `smtp` or `log` | Inquiry notification transport |

---

## 3. Frontend Environment Variables (`frontend/.env.example` & `frontend/.env.production.example`)

All frontend environment resolution is centralized inside `frontend/src/config/appConfig.js`:

| Variable | Local Development | Staging / Production | Notes |
|---|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:8000/api` | `https://your-production-domain.com/api` (or `/api` if reverse-proxied same-origin) | Consumed by `frontend/src/services/api.js` |
| `VITE_APP_NAME` | `"AERVYN: ECHOES OF TIME"` | `"AERVYN: ECHOES OF TIME"` | Display title fallback |
| `VITE_APP_ENV` | `development` | `production` | Shown cleanly in Admin sidebar footer & settings badge |
| `VITE_STORAGE_URL` | `http://127.0.0.1:8000` | `https://your-production-domain.com` (or `""` same-origin) | Used by `resolveStorageAssetUrl()` for `/uploads/` assets |

---

## 4. App Version Single Source of Truth

- **Frontend:** `APP_VERSION = '1.0.0'` in `frontend/src/config/appConfig.js` -> rendered in:
  - Admin sidebar footer (`AdminLayout.jsx`)
  - Admin System Settings header (`AdminSettingsPage.jsx`)
  - Public Landing footer (`LandingPage.jsx`)
  - Commercial Product Info page (`ProductInfoPage.jsx`)
  - In-game Settings Account panel (`GameSettings.jsx`)
- **Backend:** `config('app.version')` in `backend/config/app.php` (backed by `APP_VERSION=1.0.0`) -> returned in `GET /api/health` and `GET /api/admin/operations-monitor`.
