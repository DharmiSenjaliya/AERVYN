# AERVYN: ECHOES OF TIME — Production Operations Guide

> **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
> **Release Baseline:** `v1.1.2` + `1.2.0-framework`  
> **Official Console:** `/admin/operations` (`AdminOperationsPage.jsx`) & `/api/admin/operations/overview`

---

## 1. Daily Operational Responsibilities

1. **System Health Verification (`/admin/operations` -> Overview Tab & `/api/health`)**
   - Verify live backend telemetry probes (`PASS`, `WARNING`, `FAIL`, or `NOT CONFIGURED`):
     - **Application Runtime & Cache:** PHP version, Laravel environment (`production` vs `local`), debug mode (`APP_DEBUG=false` expected in production), cache store health.
     - **Database Engine:** Active SQL connection (`SELECT 1`), MySQL/MariaDB server version, active migration status.
     - **Storage & Uploads:** Read/write checks on `storage/app/public` and private attachment vault `storage/app/private/support_attachments/`, plus free disk space thresholds.
     - **Error Logs (`application_errors`):** Count of unresolved `NEW` or `INVESTIGATING` exceptions and recent server error volume.
     - **Queue / Scheduler / Mail / Backups:** Honestly reports `NOT CONFIGURED` or `WARNING` when `QUEUE_CONNECTION=sync`, SMTP mailer is `log`/`array`, or no verified backup execution record exists — never displays simulated green states.
2. **Buyer Support Triage (`/admin/operations` -> Support Queue)**
   - Review incoming buyer and player tickets (`OPEN`, `IN PROGRESS`, `WAITING FOR BUYER`, `WAITING FOR DEVELOPMENT`, `RESOLVED`, `CLOSED`).
   - Respond publicly to buyers via buyer-visible replies and reserve internal engineering analysis strictly for `internal_notes` (automatically stripped from all buyer API payloads).
3. **Incident & Error Tracking**
   - Triage repeating `application_errors` entries through `NEW -> INVESTIGATING -> FIXED -> VERIFIED -> CLOSED`.
   - Escalate customer-impacting outages to an `OperationalIncident` (`P0`–`P3`) with clear root cause and timeline entries.

---

## 2. Production Environments & Infrastructure Scope

AERVYN separates commercial software delivery from buyer-operated hosting:

- **Application Stack:** Laravel 12 REST API + Sanctum (`backend/`), React + Vite + Three.js (`frontend/`), MySQL 8.0+ / MariaDB 10.11+.
- **Included Scripts:** `scripts/backup-db.sh`, `scripts/backup-db.bat`, `scripts/restore-db.sh`, `scripts/restore-db.bat`, `scripts/package-buyer-release.ps1`.
- **Buyer-Configured Infrastructure (External to Codebase):**
  - Web server reverse proxy / TLS termination (Nginx, Apache, Caddy, or Cloud Load Balancer).
  - Scheduled off-site backup cron / Windows Task Scheduler invoking the provided backup scripts.
  - Production SMTP credentials (`MAIL_*`), supervisor queue worker (`QUEUE_CONNECTION=database|redis`), and external uptime/APM alerts if desired.

---

## 3. Maintenance Mode Operations

- Enable or schedule maintenance cleanly from **Admin -> Operations & Support -> Maintenance Tab** or **Admin -> System Settings**.
- API enforcement uses `CheckMaintenanceMode` middleware (`backend/app/Http/Middleware/CheckMaintenanceMode.php`):
  - Keeps `/api/health`, `/api/admin/*`, authentication routes, and `/api/product-content/*` unlocked so administrators can always log in, diagnose issues, and disable maintenance safely.
  - Exposes structured JSON (`reason`, `expected_availability`, `support_contact`) to blocked gameplay endpoints so frontends render an honest downtime notice rather than silent errors.
