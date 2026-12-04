# AERVYN: ECHOES OF TIME — Release Rollback & Deployment Recovery

> **Registry:** `software_releases` (`/admin/operations` -> Releases Tab)

---

## 1. Deployment State Machine

Every production deployment tracks discrete verification states — exit code `0` alone never marks a release valid:

```text
PREPARING -> BACKUP_COMPLETE -> DEPLOYING -> MIGRATING -> HEALTH_CHECK -> SMOKE_TEST -> RELEASED
   \-> (on error) -> FAILED -> ROLLED_BACK
```

Every tracked production release (`SoftwareRelease`) records:
- Application Version (`v1.1.2` + `1.2.0-framework`, etc.)
- Git Commit Hash / Release ZIP Checksum
- Database Migration State (`migration_requirements`)
- Frontend Build (`frontend/dist/` hash) & Backend Build
- Configuration Version & Explicit `rollback_notes`

---

## 2. Pre-Deployment & Rollback Flow

```text
Standard Rollout:
Backup -> Deploy -> /api/health & /api/health/live -> Smoke Test -> Monitor

Critical Failure Rollback:
Detect -> Stop Rollout -> Restore Previous Application Version
-> Recover Compatible DB State (if migration broke backward compatibility)
-> Verify Health & Smoke -> Resume
```

---

## 3. Safe Rollback vs. Forward-Fix Policy

- **Application Code Only Failure (No Destructive Schema Changes):** Switch webroot symlink / restore previous known-good release directory + `frontend/dist/`, run `php artisan optimize:clear && php artisan config:cache`, and mark `SoftwareRelease` `status = rolled_back`.
- **Schema Migration Failure:**
  - All AERVYN core migrations (`30` files) follow additive-only `up()` rules (`expand -> migrate -> backfill -> switch -> cleanup`).
  - Never blindly run `php artisan migrate:rollback` across live tables containing new player data if a rollback `down()` method contains `dropColumn` or `dropIfExists`. Prefer either **safe forward-fix migration** or **restoring the pre-deployment verified SQL backup** if corruption occurred.
