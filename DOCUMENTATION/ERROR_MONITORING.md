# AERVYN: ECHOES OF TIME — Safe Error Monitoring Guide (`v1.1.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Version:** `1.1.0`

---

## 1. Tracked Error Signals & Safeguards
- **Backend Application Logs:** `backend/storage/logs/laravel-*.log` (`daily` channel, `14`-day retention). Never expose stack traces or environment configuration to clients when `APP_DEBUG=false`.
- **Security Audit Logs:** `backend/storage/logs/security-*.log` (`security` channel, `30`-day retention) logging `player_registered`, `login_failed` (SHA-256 email hash only), `login_blocked_banned`, `login_blocked_inactive`, `admin_login_success`, and `admin_logout`.
- **Save & Client Error Telemetry (`telemetry_events`):** Records strictly allowlisted event types (`SAVE_FAILED`, `SAVE_CONFLICT`, `CLIENT_ERROR`) alongside safe metadata keys (`status_code`, `reason`, `revision`, `server_revision`, `context` <= 140 chars). Never stores passwords, bearer tokens, raw messages, or PII.

## 2. Admin Visibility & Resolution Workflow
1. Administrators view sanitized log tails and live system health via `/admin/dashboard` -> Operations Monitor (`GET /api/admin/operations-monitor`).
2. Aggregated `SAVE_FAILED`, `SAVE_CONFLICT`, and `CLIENT_ERROR` counts surface in `/admin/analytics` (`Technical & Save Telemetry`).
3. Player-submitted error reports link cleanly from `/admin/feedback` to known issue IDs (`known_bug_ref`) and resolution notes.
