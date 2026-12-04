# AERVYN: ECHOES OF TIME — Personal Data Export Guide

**Product:** `AERVYN: ECHOES OF TIME`  
**Implementation:** `PersonalDataExportService.php`, `PrivacyController.php` (`POST /api/privacy/data-requests`, `GET /api/privacy/exports/{id}/download`)

---

## 1. Requesting & Downloading an Export
1. Sign in and navigate to **Player Portal -> Privacy** (`/player/privacy` or `/social/privacy`).
2. Click **Request Data Export** (`POST /api/privacy/data-requests`).
3. The backend generates an owner-only JSON archive saved outside public webroots (`storage/app/private/privacy_exports/`), records a `SHA-256` checksum, and sets a **72-hour expiration window** (`AERVYN_EXPORT_EXPIRY_HOURS`).
4. Click **Download JSON** (`GET /api/privacy/exports/{id}/download`), which enforces:
   - Sanctum authentication + strict owner ID match (`403 Forbidden` for any other user).
   - Optional download token hash verification (`403` on mismatch).
   - Expiration check (`410 Gone` after 72 hours, marking job `EXPIRED`).
   - `X-Content-Type-Options: nosniff` and `Cache-Control: no-store, private`.

---

## 2. Export Contents & Exclusions

### Included (`schema_version: 1.0`, JSON)
- `account`: ID, username, display name, email, role, level, XP, Chrono Tokens, deletion status, timestamps.
- `profile`: Avatar, bio, active title, active frame.
- `privacy_settings` & `consents`: Current visibility preferences and recorded consent ledger entries.
- `player_progress`, `save_snapshots_metadata`, `new_game_plus`: Campaign slots, checkpoints, inventory, story flags, unlocked lore, combat stats, and snapshot metadata.
- `achievements`, `collectibles`, `secrets`, `side_missions`, `challenges`, `live_ops`: Player accomplishments and deterministic Chrono Token transaction ledger.
- `social`: Accepted friend IDs and display names.
- `support_and_feedback`: Submitted feedback and support tickets (serialized strictly via `toBuyerSafeArray()`).
- `recent_sessions`: Latest gameplay session timestamps and durations.

### Strictly Excluded
- Password hashes, `remember_token`, Sanctum bearer tokens, and download token hashes.
- Other players' private data, blocked-by lists, or internal moderation reports.
- Support ticket `internal_notes`, admin activity logs, system backup records, and security logs.
