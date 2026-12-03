# AERVYN: ECHOES OF TIME — Backup & Restore Manual

> **Scripts Provided:** `scripts/backup-db.sh`, `scripts/backup-db.bat`, `scripts/restore-db.sh`, `scripts/restore-db.bat`  
> **Verification Tracking:** `/admin/operations` -> Releases & Backups Tab (`BackupVerificationLog`)

---

## 1. Backup Scope

A complete recoverable snapshot of an AERVYN deployment consists of:
1. **MySQL / MariaDB Database:** Full transactional dump (`mysqldump --single-transaction --routines --triggers`) containing players, saves, admins, tickets, incidents, releases, white-label settings, and expansion unlocks.
2. **Environment Configuration:** `backend/.env` and `frontend/.env.production` (store encrypted in secrets manager — never in unencrypted public folders).
3. **Uploaded Runtime Files:** `backend/storage/app/public/` (branding overrides) and `backend/storage/app/private/support_attachments/` (buyer ticket attachments).

---

## 2. Executing a Backup

- **Linux / macOS:**
  ```bash
  ./scripts/backup-db.sh
  ```
- **Windows (XAMPP / MySQL CLI):**
  ```cmd
  scripts\backup-db.bat
  ```
- Both scripts verify dump creation and report file location; production operators must schedule cron / Task Scheduler runs and ship copies off-host with encryption enabled (`encrypted=true`).

---

## 3. Non-Destructive Restore Drill Procedure

Before trusting backups in production, verify recovery into an **isolated verification schema** (never overwrite live production directly during a drill):

1. Create temporary database (`aervyn_restore_verify`).
2. Restore latest SQL dump using `scripts/restore-db.sh` / `.bat` or `mysql aervyn_restore_verify < backup.sql`.
3. Verify table counts (`migrations`, `users`, `player_saves`, `support_tickets`) and run `php artisan migrate:status` targeting the restored DB.
4. Boot application pointing to verification schema and test `/api/health` + existing player save read.
5. Record the drill outcome honestly in **Admin -> Operations & Support -> Releases & Backups -> Log Backup / Restore Check** (`status: PASS/FAIL`, `restore_verified: true/false`).
6. Drop temporary `aervyn_restore_verify` schema once complete.
