# AERVYN: ECHOES OF TIME — Safe Database Migration Guide

**Product:** AERVYN: ECHOES OF TIME  
**ORM / Schema Tool:** Laravel 12 Migrations (`backend/database/migrations/`)  
**Current Schema:** 20 executed migrations (40 MySQL tables verified in live dump)

---

## 1. Golden Migration Rules

1. **NEVER run `php artisan migrate:fresh`** on staging or production databases containing player accounts, cloud saves, achievements, buyer inquiries, or audit logs.
2. **Always take a verified `mysqldump` snapshot** (`BACKUP_PROCEDURES.md`) immediately prior to running any migration batch.
3. **Inspection before execution:** Run `php artisan migrate:status` and `php artisan migrate --pretend` first.

---

## 2. Standard Safe Migration Workflow

```bash
cd /var/www/aervyn/backend

# 1. Inspect pending migrations
php artisan migrate:status

# 2. Preview generated SQL without modifying tables
php artisan migrate --pretend

# 3. Take pre-migration backup
bash ../scripts/backup-db.sh

# 4. Execute forward-only migrations
php artisan migrate --force

# 5. Re-verify migration status
php artisan migrate:status
```

---

## 3. Existing Applied Migration Inventory (20 Migrations)

The verified schema includes:
- Core authentication & Sanctum tokens (`users`, `cache`, `jobs`, `personal_access_tokens`)
- Multi-slot cloud progression & telemetry (`player_progress`, `game_sessions`, combat/story/save-slot extensions)
- Administrative & CMS suite (`worlds`, `missions`, `collectibles`, `feedback`, `game_settings`, `admin_activity_logs`)
- Player achievements & statistics (`achievements`, `player_achievements`)
- Social layer (`friendships`, `blocked_users`, `social_challenges`, `social_notifications`, `social_reports`)
- Commercial buyer platform (`buyer_inquiries`, `buyer_demo_tokens`, `buyer_demo_sessions`)
- Replayability & exploration (`side_missions`, `collectible_items`, `environmental_secrets`, `replay_challenges`, `ng_plus_profiles`)

---

## 4. Schema Change Rollback Policy

- Prefer **forward-fix migrations** over destructive `down()` rollbacks in production once data has been written to newly added columns.
- Only execute `php artisan migrate:rollback --step=1 --force` if a newly deployed migration fails before live traffic writes to the new structures, or restore the pre-migration SQL snapshot per `DISASTER_RECOVERY.md`.
