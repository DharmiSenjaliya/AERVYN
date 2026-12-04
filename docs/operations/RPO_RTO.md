# AERVYN: ECHOES OF TIME — RPO, RTO & PITR Policy

> **Configuration File:** [`backend/config/operations.php`](../../backend/config/operations.php)

---

## 1. Realistic Operational Targets (Configurable via `.env`)

AERVYN avoids fabricated enterprise SLAs. Targets reflect the deployed single-host / managed VPS architecture unless the buyer provisions replicated multi-zone infrastructure:

| Metric | Default Target | Configuration Key | Meaning & Honest Assumptions |
|---|---|---|---|
| **RPO (Recovery Point Objective)** | `1440` minutes (`24` hours) with daily dump schedule *(or `60`–`360` minutes if hourly cron/binlog enabled)* | `AERVYN_RPO_MINUTES` | Maximum acceptable data loss between scheduled database backups. In-game save slots also capture local/DB pre-mutation snapshots (`player_save_snapshots`) continuously for single-player save rollback during live DB availability. |
| **RTO (Recovery Time Objective)** | `120` minutes (`2` hours) | `AERVYN_RTO_MINUTES` | Realistic window to provision/repair a VPS, install dependencies (`composer install --no-dev`, `npm run build`), restore verified SQL + storage backups, pass `/api/health`, and smoke-test. *(Observed local restore drill from verified dump takes `< 1` minute once dump is on disk; full server provisioning takes longer.)* |

---

## 2. Point-in-Time Recovery (PITR) Status

```text
PITR STATUS: INFRASTRUCTURE_DEPENDENT
Configuration Flag: AERVYN_PITR_STATUS=INFRASTRUCTURE_DEPENDENT
```

- **Local Development / Default Single-Host Install:** Logical dumps via `scripts/backup-db.sh` / `.bat` support **snapshot-point recovery** (exact timestamp of each dump), **NOT** continuous second-by-second PITR.
- **Enabling True PITR in Buyer Production:** Buyers requiring sub-hour/point-in-time recovery must enable **MySQL Binary Logging (`log_bin=ON`, `binlog_format=ROW`)** or cloud-managed DB PITR (AWS RDS Automated Backups / Cloud SQL PITR / Managed MySQL snapshots) so operators can replay binary logs up to a chosen UTC recovery timestamp (`mysqlbinlog --stop-datetime="..."`) prior to running a corrupted query.
