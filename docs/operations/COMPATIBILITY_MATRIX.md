# AERVYN: ECHOES OF TIME — Compatibility & Version Matrix

**Product:** `AERVYN: ECHOES OF TIME` (`CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.`)  
**Release Baseline:** `v1.1.2` Commercial Core + `v1.2.0-framework` Expansion Architecture + Prompt 41 DR/Resilience Layer

---

## 1. Verified Runtime & Framework Stack

| Layer | Component | Verified Local Version | Minimum / Production Support Target | Notes |
| --- | --- | --- | --- | --- |
| **Backend Runtime** | PHP | `8.3.36` (ZTS VC++ 2019 x64) | PHP `8.2+` / `8.3 LTS` | Required extensions: `pdo_mysql`, `mbstring`, `openssl`, `xml`, `curl`, `json` (`opcache` recommended on PHP-FPM) |
| **Backend Framework** | Laravel Framework | `12.74.0` (`^12.0`) | Laravel `12.x` | Sanctum `^4.0` bearer/SPA authentication |
| **Database Engine** | MariaDB / MySQL | `10.11.16-MariaDB` | MariaDB `10.11+` or MySQL `8.0+` | `76` InnoDB tables, `utf8mb4_unicode_ci`, `30` additive migrations |
| **Frontend Runtime** | Node.js / npm | Node `v26.13.0`, npm `11.20.0` | Node `20+ LTS` (build-time only) | Production serves compiled static assets (`frontend/dist/`) |
| **Frontend Build** | Vite | `8.3.8` (`^8.3.6`) | Vite `8.x` | Code-split lazy chunks (`AdminOperationsPage`, `ExpansionsPage`, `/play`) |
| **Frontend UI / 3D** | React / Three.js / R3F / Drei / GSAP | React `^19.3.1`, Three `^0.187.0`, R3F `^9.8.2`, Drei `^10.7.9`, GSAP `^3.15.1` | WebGL2-capable evergreen browser | Verified in headless Chrome & Microsoft Edge (`SwiftShader` fallback in CI); physical hardware GPUs untested |
| **Client HTTP / Icons / Router** | Axios / Lucide / React Router | Axios `^1.21.1`, Lucide `^1.80.0`, Router `^7.18.7` | — | Global `503 maintenance_mode` interceptor with save-safety notice |

---

## 2. Database Schema & Save Format Compatibility

| Artifact / Field | Version | Compatibility Guarantee | Location |
| --- | --- | --- | --- |
| **Schema Migrations** | `30` additive migrations (`2024_*` through `2026_12_04_100001`) | Forward-only incremental migrations; `0` destructive `->change()` or `truncate` calls in `up()` | `backend/database/migrations/` |
| **Save Payload Format** | `save_version = 1` (`config/operations.php`) | Deterministic upgrade hook (`ProgressionIntegrityService::upgradeSaveVersionIfNeeded()`), monotonic `save_revision`, SHA-256 `player_save_snapshots` (`QUARANTINED` on mismatch) | `ProgressionIntegrityService.php`, `PlayerSaveSnapshot.php` |
| **v1.2 Expansion Schema** | `schema_version = 1.2.0` | Additive expansion tables (`content_modules`, `expansion_*`); feature flags default to `false` so v1.0/v1.1 campaigns remain unaffected | `2026_12_02_100001_create_v12_expansion_framework_tables.php` |

---

## 3. Operational Scripts & Hosting Environment Matrix

| Target | Supported Mechanism | Infrastructure Responsibility |
| --- | --- | --- |
| **Linux (Ubuntu/Debian + Nginx/Apache + PHP-FPM)** | `scripts/install-linux.sh`, `scripts/backup-db.sh`, `deployment/nginx/`, `deployment/systemd/` | Buyer configures TLS certs, systemd workers/cron (`php artisan live-ops:tick`), off-site GPG backup transfer, and MySQL binlog PITR |
| **Windows / XAMPP (Local Evaluation & Dev)** | `scripts/install-windows.bat`, `scripts/backup-db.bat`, `scripts/package-buyer-release.ps1` | Verified locally on Windows 11 + XAMPP MariaDB `10.11.16` |
| **Apache / Static Dump Protection** | `database/backups/.htaccess` + `.gitignore` | Blocks HTTP access (`Require all denied`) and prevents Git commit of `*.sql`, `*.sql.gz`, `*.sha256` |

---

## 4. Known Boundaries (Honest Disclosure)

- **GSAP Commercial Licensing:** `gsap@3.15.1` uses the Webflow/GSAP Standard "No Charge" license (`DOCUMENTATION/DEPENDENCY_LICENSE_MANIFEST.md`). Buyers should review GSAP terms against their end-product monetization model.
- **Infrastructure-Dependent Features:** Automated cron scheduling, encrypted off-site storage sync, MySQL binary-log PITR, and multi-region failover are external to the codebase and must be provisioned by the buyer's ops team (`config/operations.php` reports them honestly as `INFRASTRUCTURE_DEPENDENT`).
- **Live Cloud Hosting Untested Here:** Local MariaDB, local PHP `artisan serve`, Vite preview, and isolated clean-ZIP extraction are verified; multi-server production Linux cloud failover is not simulated locally.
