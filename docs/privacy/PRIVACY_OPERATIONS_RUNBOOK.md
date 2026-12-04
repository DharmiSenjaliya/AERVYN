# AERVYN: ECHOES OF TIME — Privacy Operations & RBAC Runbook

**Product:** `AERVYN: ECHOES OF TIME`  
**Interfaces:** `/admin/privacy`, `/player/privacy`, `php artisan privacy:cleanup`

---

## 1. Administrative Roles & Least-Privilege Access (`RoleMiddleware`)

| Role | Permitted Privacy & System Scope | Explicitly Blocked Scope |
| --- | --- | --- |
| `super_admin` / `admin` | Full governance: retention policies, retention execution, scheduled deletion execution/rejection, privacy audit logs, admin users, security overview, system settings, branding, operations | — |
| `support_manager` | Player lookup/status, support tickets, feedback, social moderation, **viewing `/api/admin/privacy/overview` (redacted audit omitted)** & triaging data request status (`PROCESSING/COMPLETED/REJECTED`) | Cannot execute/reject account deletions, cannot edit retention policies, cannot access buyer proposals/licenses or system secrets |
| `commercial_manager` | Buyer inquiries CRM, proposals, private buyer demo links, commercial licenses, marketing product content | Cannot access player privacy exports/deletions, system logs, or admin user CRUD |
| `game_manager` | Worlds, missions, collectibles, side content, media, story, live ops events, v1.2 expansions | Cannot access buyer leads, commercial licenses, player privacy requests, or admin users |
| `analyst` | Read analytics dashboards, anonymized CSV/JSON exports (`/api/admin/analytics*`) | Cannot access buyer inquiries, player privacy exports, or mutate player/admin accounts |

---

## 2. Daily & On-Demand Retention Commands

```bash
# Non-destructive dry-run preview (logs affected candidate counts without modifying rows/files)
php artisan privacy:cleanup --dry-run

# Live execution of enabled auto-cleanup rules only (never forces disabled policies)
php artisan privacy:cleanup

# Live execution including matured scheduled account deletions past 14-day grace period
php artisan privacy:cleanup --process-deletions
```

The Laravel scheduler (`routes/console.php`) registers `privacy:cleanup` daily (`->withoutOverlapping(10)`). Ensure host cron/systemd runs `php artisan schedule:run` every minute in production.

---

## 3. Standard Privacy Triage Steps

1. **Data Access Requests:** Self-service exports generate automatically as JSON in `storage/app/private/privacy_exports/` with a 72-hour expiration. Staff can track status in `/admin/privacy`.
2. **Deletion Requests:** Wait out the 14-day grace period unless an authorized `super_admin` manually executes/rejects in `/admin/privacy` after confirming verification.
3. **Log Redaction:** `App\Logging\RedactSensitiveDataTap` runs on `single`, `daily`, and `security` log channels, and `AdminActivityLog::log()` filters details through `PrivacyRedactionService::redactArray()`.
