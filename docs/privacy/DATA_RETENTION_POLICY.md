# AERVYN: ECHOES OF TIME — Data Retention & Lifecycle Policy

**Product:** `AERVYN: ECHOES OF TIME`  
**Configuration Source:** `backend/config/privacy.php` + `retention_policies` DB table + `php artisan privacy:cleanup`

---

## 1. Retention Schedule Overview

| Category Key | Target Data | Retention Window | Action Type | Default Auto-Cleanup | Operational Rationale |
| --- | --- | --- | --- | --- | --- |
| `expired_exports` | `data_export_jobs` + `storage/app/private/privacy_exports/` | `72` hours expiry (`3` days cleanup) | **DELETE** | `Enabled` | Minimizes exposure of complete personal JSON packages stored on disk |
| `expired_tokens_sessions` | Expired `personal_access_tokens`, stale `sessions`, `password_reset_tokens` | `30` days | **DELETE** | `Enabled` | Limits credential/session replay surface |
| `expired_demo_records` | `buyer_demo_sessions`, `commercial_demo_telemetry`, expired/revoked `buyer_demo_access` | `90` days | **DELETE** | `Disabled` (manual/admin toggle) | Retains short-term B2B evaluation telemetry without indefinite prospect session retention |
| `resolved_error_logs` | Resolved `application_errors` | `180` days | **DELETE** | `Disabled` (manual/admin toggle) | Preserves diagnostic history for regression checks before pruning |
| `telemetry_events` | `telemetry_events.user_id` | `365` days | **ANONYMIZE** (`user_id = null`) | `Disabled` (manual/admin toggle) | Unlinks telemetry from player identities while preserving aggregate funnel/world stats |
| `support_privacy_audit_history` | `support_tickets`, `privacy_audit_logs` | `730` days | **ANONYMIZE** (on deletion/request) | `Disabled` | Maintains audit/accountability evidence for commercial support & DSR compliance |
| **Application File Logs** | `storage/logs/laravel-*.log` & `security-*.log` | `14d` app / `30d` security (`config/logging.php`) | **ROTATE / DELETE** | Laravel daily channel | Operational & security incident diagnostics with automated Monolog credential redaction |

## 2. Deletion vs. Anonymization vs. Pseudonymization
- **Permanent Deletion:** Removes personal gameplay saves (`player_progress`, `player_save_snapshots`), inventory, collectibles, achievements, friendships, blocks, social activities, notification preferences, active tokens, and disk export archives.
- **Pseudonymization / Anonymization:** Replaces `users` identity columns with `DeletedUser#<id>` and randomized non-routable email (`deleted_<id>_<rand>@anonymized.local`), unlinks `user_id` from `telemetry_events` and `application_errors`, and preserves non-PII financial/security audit trails (`live_event_currency_transactions`, `privacy_audit_logs`, `commercial_licenses`).
- **No Unapproved Wipe:** Critical active player progress is **never** automatically deleted by retention cleanup unless the player verified an account deletion request and its 14-day grace period elapsed (`--process-deletions` or explicit Super Admin execution).
