# AERVYN: ECHOES OF TIME — Database Setup & Schema Guide

**Engine Compatibility:** MySQL `8.0+` or MariaDB `10.11+` (`10.11.16-MariaDB` verified locally)  
**Database Name:** `aervyn_db` (`utf8mb4` / `utf8mb4_unicode_ci`)  
**Current Verified Scale:** `68` InnoDB tables, `27` incremental migrations (`27/27 [Ran]`), `76` foreign keys, `33` unique constraints, `0` tables without primary keys.

---

## 1. Create Database (Clean Setup)

```sql
CREATE DATABASE IF NOT EXISTS aervyn_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Create a dedicated non-root database user with least-privilege permissions (`SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, DROP` during migrations) and configure `backend/.env`:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=aervyn_db
DB_USERNAME=aervyn_user
DB_PASSWORD=REPLACE_WITH_SECURE_DB_PASSWORD
```

---

## 2. Run Incremental Migrations & Initial Admin Setup

**NEVER execute `php artisan migrate:fresh` against a live or shared database.** Always run incremental migrations:

```powershell
cd backend
php artisan migrate --force
php artisan db:seed --class=AchievementSeeder --force
php artisan db:seed --class=SideMissionsAndCollectiblesSeeder --force
php artisan db:seed --class=ExpansionFrameworkSeeder --force
php artisan aervyn:create-admin
```

*(Note: `DatabaseSeeder` and `LiveOpsSeeder` optionally seed sample demonstration accounts for local staging; in production create administrators strictly via `php artisan aervyn:create-admin` and skip sample demo player accounts.)*

---

## 3. Key Domain Relationships & Indexes

- **Core Users & Progression:** `users` -> `1:N` `player_progress` (`unique(user_id, world_id, save_slot)` covering Manual Slots `1–3` & NG+ Slot `4`), `game_sessions`, `user_achievements` (`unique(user_id, achievement_id)`).
- **Content & Live Ops:** `worlds` -> `1:N` `missions`, `collectibles`; `live_events` -> `1:N` `live_event_challenges`, `event_participants`, `live_event_currency_transactions`.
- **Analytics & Commercial Governance:** Indexed `telemetry_events`, `application_errors`, `buyer_inquiries`, `buyer_demo_access`, `commercial_licenses`, and `commercial_license_audit_logs` (`2026_12_01_500001_add_performance_indexes`).
- **v1.2 Expansion Module Schema:** `content_modules` -> `content_module_versions`, `expansion_worlds`, `expansion_chapters`, `expansion_missions`, `expansion_entities`, `player_content_entitlements`, `player_expansion_states` (`unique(user_id, save_slot, module_id, is_preview_state)`).
