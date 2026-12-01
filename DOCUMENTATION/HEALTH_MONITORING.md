# AERVYN: ECHOES OF TIME — Health & Operations Monitoring Guide

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Public Readiness Endpoint (`GET /api/health`)

Handled by `App\Http\Controllers\HealthController@check`.  
Designed for load balancers, uptime monitors, and post-deployment smoke tests.

### Verified Checks
- **Database (`database`):** Executes PDO verification and `SELECT 1`.
- **Cache (`cache`):** Performs temporary `Cache::put`/`Cache::get` probe.
- **Storage (`storage`):** Verifies `storage/logs` and `storage/framework` directories exist and are writable.

### Sample Response (`200 OK` when healthy, `503` if degraded)
```json
{
  "status": "ok",
  "app": "AERVYN: ECHOES OF TIME",
  "version": "1.0.0",
  "environment": "production",
  "timestamp": "2026-12-01T12:00:00+00:00",
  "checks": {
    "database": "ok",
    "cache": "ok",
    "storage": "ok"
  }
}
```
> **Security Boundary:** Never emits DB hostnames, credentials, `APP_KEY`, server filesystem paths, or raw exception stack traces.

---

## 2. Admin Operations Monitor (`GET /api/admin/operations-monitor` & Admin Dashboard)

Protected strictly by `auth:sanctum` + `admin` middleware (`AdminDashboardController@operationsMonitor`), rendered inside `/admin/dashboard` under **Production Operations & System Health Monitor**.

### Real Measured Data Displayed
- **Service Health Status:** Live API, MySQL Database, Cache Driver, and Writable Storage checks.
- **Runtime Identity:** Active `version`, `environment`, `debug_mode`, PHP version, Laravel version, cache driver, and queue connection.
- **Live Activity Counters (Database Queries):**
  - `active_sessions_15m`: Unended `game_sessions` active within the last 15 minutes
  - `registrations_24h`: New player accounts created in the past 24 hours
  - `inquiries_24h`: Commercial `buyer_inquiries` submitted in the past 24 hours
- **Audit & Diagnostics Feeds:**
  - Latest 8 `admin_activity_logs` events
  - Up to 10 recent `ERROR`/`CRITICAL`/`WARNING` entries parsed from `backend/storage/logs/*.log` with absolute paths, Bearer tokens, and secret keys scrubbed cleanly

> **Honesty Guarantee:** Neither the API nor Admin UI invents historical uptime percentages, synthetic CPU graphs, or fake RPS counters. Metrics not captured natively (such as long-term external availability SLA) require an external APM/uptime probe targeting `/api/health`.

---

## 3. Application & Security Log Channels (`backend/config/logging.php`)

- **Default Channel (`daily`):** `backend/storage/logs/laravel-YYYY-MM-DD.log` (`LOG_DAILY_DAYS=14`).
- **Dedicated Security Channel (`security`):** `backend/storage/logs/security-YYYY-MM-DD.log` (`LOG_SECURITY_DAYS=30`) recording:
  - `player_registered` (`user_id`, `ip`)
  - `login_failed` (`email_sha256`, `ip`, truncated `user_agent`)
  - `login_blocked_banned` & `login_blocked_inactive` (`user_id`, `ip`)
  - `admin_login_success` & `admin_logout` (`user_id`, `role`, `ip`) — mirrored to `admin_activity_logs`

---

## 4. Standardized Error Responses & Frontend Recovery

- **Backend (`bootstrap/app.php`):** All `/api/*` exceptions normalize to `{ "success": false, "message": "...", "errors": ... }` (`401`, `403`, `404`, `422`, `429`, `500`), suppressing exception messages when `APP_DEBUG=false`.
- **Frontend (`services/api.js` + `GlobalErrorToast.jsx`):** Dispatches `aervyn:api-error` on unexpected 5xx, timeout, or network outage errors and displays an accessible recovery banner with **Retry**, **Launcher**, and **Dashboard** actions.
