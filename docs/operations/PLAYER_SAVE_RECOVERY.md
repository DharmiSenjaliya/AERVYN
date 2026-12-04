# AERVYN: ECHOES OF TIME — Player Save Validation, Versioning & Recovery

> **Models & Services:** `PlayerProgress`, `PlayerSaveSnapshot`, `ProgressionIntegrityService`  
> **Endpoints:** `POST /api/game/save`, `GET /api/game/slots/{slot}/snapshots`, `POST /api/game/slots/{slot}/restore/{snapshotId}`

---

## 1. Three-Layer Save Protection Model

AERVYN isolates story campaign progress per `(user_id, world_id, save_slot)` (`1–3` manual slots, `4` NG+) using three layered safeguards:

1. **Current Save (`player_progress`):**
   - Tracks `save_version` (`1`), optimistic concurrency `save_revision` (`409 Conflict` if an older client overwrites a newer cloud save), and `last_valid_checkpoint`.
2. **Previous Valid Save (`player_save_snapshots` — `auto_pre_save`, `pre_copy`, `pre_reset`, `pre_delete`):**
   - Before any meaningful save mutation, world reset (`POST /api/game/reset`), slot copy (`POST /api/game/slots/{slot}/copy`), or slot clear (`DELETE /api/game/slots/{slot}`), `ProgressionIntegrityService::captureSnapshot()` transactionally archives the prior valid save payload inside `DB::transaction(...)` with a canonical **SHA-256 checksum** (`checksum_sha256`).
   - Routine automatic snapshots are bounded (`AERVYN_MAX_SAVE_SNAPSHOTS`, default `5` per `(user_id, world_id, save_slot)`).
3. **Quarantine & Integrity Rejection (`SAVE_VALIDATION_REJECTED`):**
   - `ProgressionIntegrityService::validateSavePayloadIntegrity()` rejects invalid world IDs, out-of-range steps, forged progression fields (`xp`, `level`, `chrono_tokens`, `role`, `is_admin`, `is_banned`), malformed `checkpoint_position` coordinates, negative `combat_stats`, oversized inventory (`>60` items), and non-string/oversized flags (`HTTP 422`) **before** mutating `player_progress`, leaving existing valid progress untouched.

---

## 2. Save Versioning & Schema Compatibility

- Every `player_progress` row carries `save_version` (current baseline: `1`).
- On `GET /api/game/state`, `ProgressionIntegrityService::upgradeSaveVersionIfNeeded()` safely normalizes legacy `null`/`0` versions to `1` and backfills `last_valid_checkpoint` without altering player progression or wiping saves.

---

## 3. Player & Admin Recovery Flow

1. List recoverable snapshots for a slot: `GET /api/game/slots/{slot}/snapshots` (returns `id`, `world_id`, `snapshot_reason`, `status`, `checksum_valid`, `current_step`, `checkpoint_id`, `playtime_seconds`, `created_at`).
2. Trigger recovery: `POST /api/game/slots/{slot}/restore/{snapshotId}`:
   - Enforces strict account/slot ownership (other accounts receive `HTTP 403`).
   - Recomputes canonical JSON SHA-256 and compares against `checksum_sha256`. Any tampered snapshot fails `422` and transitions automatically to `status = QUARANTINED`.
   - Wraps current-state pre-restore backup + payload restoration inside `DB::transaction` with `lockForUpdate()`, incrementing `save_revision` and recording `SAVE_RECOVERED` telemetry.
