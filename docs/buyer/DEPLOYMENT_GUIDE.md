# AERVYN: ECHOES OF TIME — Deployment Architecture & Options

## 1. Verified vs Supported Hosting Models
- **Local Windows Dev / Verification Stack:** **Verified** (`PHP 8.3.36` + `10.11.16-MariaDB` + Vite `8.3.8` static preview).
- **Linux VPS / Dedicated Host (Nginx + PHP-FPM OPcache + MySQL 8.0+ / MariaDB 10.11+ + SSL):** **Expected to work / Configured via templates** (`deployment/nginx/aervyn.conf`, `deployment/systemd/aervyn-serve.service`, `deployment/supervisor/aervyn-worker.conf`) — requires target production staging smoke test by buyer ops (`NOT TESTED` on live cloud).
- **Split Architecture (Managed DB + CDN/Static Frontend Host + Laravel API VPS):** Supported cleanly via `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS`, and `VITE_API_URL`.

## 2. Production Hardening Checklist
1. Ensure `APP_ENV=production` and `APP_DEBUG=false` in `backend/.env`.
2. Serve exclusively over HTTPS TLS and set `SESSION_SECURE_COOKIE=true`.
3. Configure Nginx SPA fallback to serve `frontend/dist/index.html` and proxy `/api` & `/uploads` to Laravel `backend/public/`.
4. Register scheduler cron (`* * * * * cd /var/www/aervyn/backend && php artisan live-ops:tick >> /dev/null 2>&1`) and queue worker (`php artisan queue:work` via Supervisor).
5. Run `php artisan optimize` (`config:cache`, `route:cache`, `view:cache`) and confirm `GET /api/health` returns HTTP `200`.
