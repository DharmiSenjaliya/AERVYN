# AERVYN: ECHOES OF TIME — Backup Policy & Security Standard

> **Config Reference:** [`backend/config/operations.php`](../../backend/config/operations.php)  
> **Backup Access Controls:** [`database/backups/.htaccess`](../../database/backups/.htaccess) & [`.gitignore`](../../.gitignore)

---

## 1. Backup Types & Covered Scope

| Backup Type | Covered Data | Explicitly Excluded |
|---|---|---|
| **Full Database Backup** | All MySQL/MariaDB tables (`users`, `player_progress`, `player_save_snapshots`, `game_sessions`, `achievements`, `live_events`, `buyer_inquiries`, `buyer_proposals`, `commercial_licenses`, `support_tickets`, `operational_incidents`, `game_settings`, etc.) | Uncommitted ephemeral client state |
| **Incremental / Differential** | Infrastructure-dependent (MySQL binlog segments or filesystem rsync/snapshot deltas if enabled on buyer host) | Never faked if single-dump cron is used |
| **Configuration Baseline** | Non-secret `.env.example` / `frontend/.env.production.example` & Nginx/deployment templates | **Real `APP_KEY`, DB passwords, Sanctum/API tokens never stored in Git** |
| **Application Release Record** | Version (`software_releases`), Git commit hash, migration count, build bundle tag, deployment timestamp | Local `node_modules/`, `vendor/` build caches |
| **Persistent Asset Backup** | `backend/storage/app/public/` (branding/media uploads) & `backend/storage/app/private/support_attachments/` | `storage/logs/*.log`, `storage/framework/cache/`, `dist/` rebuildable outputs |

---

## 2. Configurable Retention Rules

Configured via `backend/config/operations.php` (never locked inside application logic):
- **Daily Retention:** `AERVYN_BACKUP_RETENTION_DAILY` (default: `7` backups)
- **Weekly Retention:** `AERVYN_BACKUP_RETENTION_WEEKLY` (default: `4` backups)
- **Monthly Retention:** `AERVYN_BACKUP_RETENTION_MONTHLY` (default: `6` backups)

---

## 3. Lifecycle Verification & Encryption Disclosures

Every entry tracked in `backup_verification_logs` uses explicit verification states:

- `CREATED` -> Dump or archive file generated (not yet verified or restore-tested)
- `VERIFIED` -> File presence, non-zero `size_bytes`, metadata (`app_version`, `migration_count`), and `checksum_sha256` sidecar confirmed
- `RESTORE_TESTED` -> Full non-destructive restore drill executed against an isolated verification schema with `migrate:status` & boot checks passing
- `FAILED` -> Dump missing, zero bytes, checksum mismatch, or restore error
- `EXPIRED` -> Aged out under retention policy

> **Honest Encryption Disclosure (`AERVYN_BACKUP_ENCRYPTION=INFRASTRUCTURE_DEPENDENT`):**  
> Local `scripts/backup-db.sh` / `.bat` write plain SQL / gzip + `.sha256` files protected by filesystem permissions and `.htaccess` (`Require all denied`, never inside `public/`). Production operators **must** enable disk-level or GPG/KMS encryption (`AES-256` / Cloud SSE-KMS) before shipping backups off-host.
