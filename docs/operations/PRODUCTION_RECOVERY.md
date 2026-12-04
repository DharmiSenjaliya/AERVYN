# AERVYN: ECHOES OF TIME — Production Recovery, Secret Rotation & Admin Recovery

---

## 1. Clean Environment Rebuild Specification

1. **Dependencies & Tooling (Verified against `composer.lock` & `package-lock.json`):**
   - PHP `8.2+` with `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`
   - Composer `2.x` (`composer install --no-dev --optimize-autoloader`)
   - Node.js `20+ LTS` & npm (`npm ci && npm run build`)
   - MySQL `8.0+` or MariaDB `10.11+`
2. **Backend Clean Recovery Steps:**
   ```bash
   cd backend
   composer install --no-dev --optimize-autoloader --no-interaction
   cp .env.example .env
   php artisan key:generate --force
   # Populate DB_*, APP_URL, FRONTEND_URL, SANCTUM_STATEFUL_DOMAINS, CORS_ALLOWED_ORIGINS
   php artisan migrate --force    # Or import verified SQL backup first, then verify migrate:status
   php artisan storage:link
   php artisan config:cache && php artisan route:cache && php artisan view:cache
   ```
3. **Frontend Clean Recovery Steps:**
   ```bash
   cd frontend
   npm ci
   cp .env.production.example .env.production
   # Populate VITE_API_URL
   npm run build
   ```
4. **Queue & Scheduler Recovery:**
   - Start Queue Worker (if `QUEUE_CONNECTION=database`): `php artisan queue:work --sleep=3 --tries=3` under `systemd` / Supervisor; inspect failed jobs via `php artisan queue:failed` and `GET /api/admin/operations/overview`.
   - Restore Scheduler Cron (`* * * * * php /path/to/backend/artisan schedule:run >> /dev/null 2>&1`): executes `live-ops:tick` every minute (`withoutOverlapping(5)`) and updates `aervyn_scheduler_heartbeat` (`checks.scheduler = ok` on `/api/health`).
5. **Log Retention & Hygiene:**
   - `.env.example` configures `LOG_CHANNEL=daily`, `LOG_DAILY_DAYS=14`, `LOG_SECURITY_DAYS=30`. Never log passwords, Sanctum bearer tokens, `.env` secrets, or private keys.

---

## 2. Controlled Secret & Credential Rotation

| Secret / Credential | Rotation Procedure (Minimal Player Disruption) |
|---|---|
| **Database Credentials** | Create secondary DB user (`aervyn_user_v2`) with identical grants -> update `backend/.env` -> reload config (`php artisan config:cache`) -> verify `/api/health` -> revoke old DB user. |
| **`APP_KEY`** | Rotating `APP_KEY` invalidates encrypted cookies/payloads. Schedule brief Maintenance Window, generate new key (`php artisan key:generate`), clear sessions/caches (`php artisan optimize:clear`), force fresh admin/player login. |
| **Sanctum / Compromised Tokens** | Revoke impacted user tokens cleanly via `personal_access_tokens` table deletion scoped to impacted `tokenable_id` (or full table revocation after P0 security incident). |
| **SMTP / Third-Party Keys** | Update `MAIL_*` / external credentials in `backend/.env` -> `php artisan config:cache` -> revoke old provider key. |

---

## 3. Secure Administrative Account Recovery (Zero Backdoors)

AERVYN **never** creates hidden backdoor accounts or hardcoded fallback passwords. If all admin accounts are locked, disabled, or credentials lost, recover strictly via shell/SSH access on the host:

1. **Create a Fresh Verified Admin (Official CLI):**
   ```bash
   cd backend
   php artisan aervyn:create-admin
   ```
2. **Reactivate / Reset Compromised Admin Cleanly via Artisan Tinker:**
   - Verify target user ID & `role = 'admin'`, rotate password (`Hash::make(...)`), revoke old Sanctum tokens (`$user->tokens()->delete()`), re-enable `is_active = true`, `is_banned = false`, and log action in `AdminActivityLog`.
