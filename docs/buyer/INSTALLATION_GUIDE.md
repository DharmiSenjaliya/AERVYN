# AERVYN: ECHOES OF TIME — Clean Installation Guide

**Portable Setup:** Run inside any extracted directory (`cd <project-root>`). Never commit real `.env` secrets.

## 1. Automated Setup Scripts
- **Linux / macOS:** `bash scripts/install-linux.sh`
- **Windows:** `scripts\install-windows.bat`

## 2. Step-by-Step Windows PowerShell / CLI Setup

### Backend (`backend/`)
```powershell
cd backend
composer install --no-dev --optimize-autoloader
copy .env.example .env
php artisan key:generate
# Set DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD in .env
php artisan migrate --force
php artisan storage:link
php artisan aervyn:create-admin
# Optional local demo content seeders (never run destructive resets in production):
# php artisan db:seed --class=AchievementSeeder --force
# php artisan db:seed --class=SideMissionsAndCollectiblesSeeder --force
# php artisan db:seed --class=ExpansionFrameworkSeeder --force
php artisan serve
```

### Frontend (`frontend/`)
```powershell
cd frontend
npm install
copy .env.production.example .env.production
# Configure VITE_API_URL in .env.production (e.g., https://api.yourdomain.com/api or /api)
npm run build
# Static assets build to frontend/dist/
```
