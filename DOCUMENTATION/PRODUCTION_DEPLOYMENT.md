# AERVYN: ECHOES OF TIME — Production Deployment Guide

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0  
**Architecture:** Separate React + Vite SPA (`frontend/`) + Laravel 12 REST API (`backend/`) + MySQL 8.0+

---

## 1. Server Requirements

| Component | Production Specification |
|---|---|
| Operating System | Ubuntu 22.04 LTS / 24.04 LTS or Debian 12 (Windows IIS/Apache supported via `scripts/deploy.bat`) |
| Web Server | Nginx 1.22+ + PHP-FPM 8.2+ (template in `deployment/nginx/aervyn.conf`) or Apache 2.4+ (`deployment/apache/aervyn.conf`) |
| PHP Runtime | PHP 8.2+ with `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `fileinfo`, `gd` |
| Database | MySQL 8.0+ or MariaDB 10.6+ (InnoDB engine, `utf8mb4_unicode_ci`) |
| Build Toolchain | Node.js 20+ (tested on Node v26), npm, Composer 2.x |
| TLS / HTTPS | Valid SSL certificate required (e.g., Certbot / Let's Encrypt) |

---

## 2. Directory Layout on Target Server

```text
/var/www/aervyn/
├── backend/          # Laravel 12 API root (Document API via backend/public)
│   ├── public/uploads/  # Persistent uploaded white-label & media files (.htaccess blocks script exec)
│   └── storage/      # Writable by web user (logs, framework cache)
├── frontend/
│   └── dist/         # Compiled static Vite SPA served directly by Nginx / Apache
├── deployment/       # Reference nginx, apache, systemd, and supervisor configs
└── scripts/          # Deployment & DB backup/restore helpers
```

> **Static Assets Preservation:** Ensure `frontend/public/assets/aervyn-logo.png` and `frontend/public/assets/screenshots/*.png` are present prior to `npm run build` so they copy cleanly into `frontend/dist/assets/`.

---

## 3. Step-by-Step Production Deployment

### Step 1: Prepare Environment Files
1. Configure backend `.env` from `backend/.env.example`:
   - Generate a fresh key: `php artisan key:generate`
   - Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_VERSION=1.0.0`
   - Set production `APP_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `SANCTUM_STATEFUL_DOMAINS`
   - Set strong MySQL credentials (`DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`)
2. Configure frontend `.env.production` from `frontend/.env.production.example`:
   - Set `VITE_API_URL=https://your-production-domain.com/api`
   - Set `VITE_STORAGE_URL=https://your-production-domain.com`
   - Set `VITE_APP_NAME="AERVYN: ECHOES OF TIME"` and `VITE_APP_ENV=production`
   - **Never** place database passwords, SMTP credentials, or `APP_KEY` inside `frontend/.env*`.

### Step 2: Install Dependencies & Run Safe Migrations
```bash
cd /var/www/aervyn/backend
composer install --no-dev --optimize-autoloader --no-interaction
php artisan migrate --force
```
> **CRITICAL DATABASE SAFETY RULE:** Never execute `php artisan migrate:fresh` in production. Always use `php artisan migrate --force`.

### Step 3: Cache Backend Configuration & Routes
```bash
cd /var/www/aervyn/backend
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### Step 4: Compile Frontend Production Bundle
```bash
cd /var/www/aervyn/frontend
npm ci
npm run build
```

### Step 5: Configure Permissions & Web Server
```bash
sudo chown -R www-data:www-data /var/www/aervyn/backend/storage /var/www/aervyn/backend/bootstrap/cache /var/www/aervyn/backend/public/uploads
sudo chmod -R 775 /var/www/aervyn/backend/storage /var/www/aervyn/backend/bootstrap/cache /var/www/aervyn/backend/public/uploads
sudo cp /var/www/aervyn/deployment/nginx/aervyn.conf /etc/nginx/sites-available/aervyn.conf
sudo ln -sf /etc/nginx/sites-available/aervyn.conf /etc/nginx/sites-enabled/aervyn.conf
sudo nginx -t && sudo systemctl reload nginx
```
Alternatively, execute `bash scripts/deploy.sh` after `.env` and web server setup.

### Step 6: Optional Background Queue Worker
If queue jobs or mail notifications are moved from `sync`/`database` async delivery, enable `deployment/supervisor/aervyn-worker.conf`.

---

## 4. Post-Deployment Verification Checklist

1. Verify `GET https://your-domain.com/api/health` returns HTTP `200` with `status: "ok"` and all checks (`database`, `cache`, `storage`) reporting `"ok"`.
2. Load `https://your-domain.com/` and verify official logo rendering (`aervyn-logo.png`), public product content, and browser console cleanliness.
3. Verify `/demo` WebGL slice renders cleanly and `/admin/login` authenticates without CORS or CSRF failures.
4. Confirm `/admin/dashboard` loads **Production Operations & System Health Monitor** telemetry with real `version: 1.0.0` and `environment: production`.
5. Attempt access to `/uploads/test.php` (if present in security verification) or `.env` and verify HTTP `403`/`404` denial.
