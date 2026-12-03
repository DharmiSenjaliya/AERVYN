# AERVYN: ECHOES OF TIME — Environment Configuration Reference

## 1. Backend Template (`backend/.env.example`)
- **Application:** `APP_NAME="AERVYN: ECHOES OF TIME"`, `APP_VERSION=1.1.2`, `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY=` (generated via `php artisan key:generate`), `APP_URL`, `FRONTEND_URL`.
- **Database:** `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE=aervyn_db`, `DB_USERNAME`, `DB_PASSWORD` (replace placeholder before start).
- **Auth, Session & CORS:** `SANCTUM_STATEFUL_DOMAINS`, `SANCTUM_TOKEN_EXPIRATION=1440`, `SESSION_DRIVER=database`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE=true`, `CORS_ALLOWED_ORIGINS`, `CORS_SUPPORTS_CREDENTIALS=true`.
- **Cache, Queue, Storage & Mail:** `FILESYSTEM_DISK=public`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database`, `MAIL_MAILER=log` (configure SMTP for live mail).

## 2. Frontend Templates (`frontend/.env.example`, `frontend/.env.production.example`)
- `VITE_API_URL` (`http://127.0.0.1:8000/api` for local dev; `/api` or `https://api.yourdomain.com/api` for production).
- `VITE_APP_NAME="AERVYN: ECHOES OF TIME"`, `VITE_APP_VERSION=1.1.2`, `VITE_APP_ENV=production`, `VITE_STORAGE_URL=`.
- **Rule:** Never place database credentials, private keys, or SMTP passwords inside `VITE_*` variables.
