# AERVYN: ECHOES OF TIME — Backup Procedures Manual

**Product:** AERVYN: ECHOES OF TIME  
**Version:** 1.0.0

---

## 1. Critical Assets Requiring Backup

| Asset | Location | Backup Method | Recommended Frequency |
|---|---|---|---|
| **MySQL Database** | Schema `aervyn_db` (users, saves, inquiries, settings, social, logs) | `mysqldump --single-transaction --quick` | Daily automated + pre-release manual |
| **Uploaded Branding & Media** | `backend/public/uploads/` & `backend/public/assets/worlds/` | Compressed tarball / `rsync` | Daily + after admin uploads |
| **Server Environment Secrets** | `backend/.env` & `frontend/.env.production` | Encrypted password vault / secret manager | Upon every credential/key rotation |
| **Application Source Code** | Git repository / release archive | Immutable version tags | Per release |

---

## 2. Included Automated Backup Scripts

### Linux (`scripts/backup-db.sh`)
- Reads MySQL connection parameters securely from interactive input or environment (no hardcoded credentials).
- Writes compressed archives to `database/backups/aervyn_backup_<YYYYMMDD_HHMMSS>.sql.gz`.
- Example automated cron entry (using `.my.cnf` with `0600` permissions — never pass password on command line in cron):
  ```cron
  0 2 * * * mysqldump --defaults-extra-file=/root/.my.cnf --single-transaction --quick aervyn_db | gzip > /var/backups/aervyn/db_$(date +\%Y\%m\%d_\%H\%M\%S).sql.gz
  ```

### Windows (`scripts/backup-db.bat`)
- Interactive utility dumping to `database\backups\aervyn_backup_<TIMESTAMP>.sql`.
- Uses `--single-transaction --quick` to dump InnoDB tables consistently without locking active gameplay saves.

---

## 3. Uploaded Assets & Environment Backup

```bash
# Archive uploaded branding assets (white-label logos, custom media)
tar -czf /var/backups/aervyn/uploads_$(date +%Y%m%d).tar.gz -C /var/www/aervyn/backend/public uploads
```

---

## 4. Non-Destructive Backup Verification Record

- **Verified Execution:** `mysqldump --single-transaction --quick` executed directly against local MySQL database `aervyn_db`.
- **Measured Result:** Exit code `0`, `430,293` bytes written cleanly, `40` `CREATE TABLE` definitions verified, zero mutation to live `aervyn_db` tables.
- **Retention & Off-Site Rule:** Retain at least 14 daily dumps, 4 weekly snapshots, and store encrypted copies off-server (object storage / isolated backup host). Do **not** commit `.sql` / `.sql.gz` dumps into Git (enforced via root `.gitignore`).
