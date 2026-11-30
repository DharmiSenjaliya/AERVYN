# AERVYN: ECHOES OF TIME — CLOUD SAVE & PERSISTENCE SPECIFICATION

## 1. Overview

The AERVYN Persistence System provides multi-slot cloud storage, network failure tolerance, local caching, and seamless background synchronization. It ensures player campaign progress is never lost across client restarts, unexpected network drops, or browser tab terminations.

---

## 2. Database Schema

### 2.1 Table: `player_progress`
Extended via migration `2026_11_27_020001_add_save_slots_and_session_recovery_tables.php`:

| Column | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | bigint unsigned | Auto-increment, Primary Key | Unique progress row ID |
| `user_id` | bigint unsigned | Foreign Key -> `users(id)`, Indexed | Owner of the save |
| `save_slot` | tinyint unsigned | Default `1`, Indexed | Slot selector (1, 2, or 3) |
| `world_id` | varchar(255) | Default `'world_1'` | Target timeline identifier |
| `current_mission` | varchar(255) | Default `'Awakening the Keystone'` | Active mission title |
| `current_step` | int unsigned | Default `1` | Mission step (1 to 10) |
| `completed_objectives` | json | Nullable | Array of objective keys achieved |
| `inventory` | json | Nullable | Array of collected artifact objects |
| `checkpoint_id` | varchar(255) | Nullable | Unique checkpoint anchor ID |
| `checkpoint_position` | json | Nullable | `{ x, y, z }` spawn coordinates |
| `is_completed` | boolean | Default `false` | World completion status |
| `ending_selected` | varchar(255) | Nullable | `'ending_a'` or `'ending_b'` |
| `campaign_completed` | boolean | Default `false` | True if final chapter completed |
| `story_journal` | json | Nullable | Array of unlocked lore IDs |
| `playtime_seconds` | int unsigned | Default `0` | Cumulative gameplay duration |
| `created_at` / `updated_at` | timestamp | Nullable | Timestamps |

**Indexes:**
- `idx_player_progress_user_slot`: Index on `(user_id, save_slot)`

### 2.2 Table: `game_sessions`
Enhanced with heartbeat, checkpoint anchor, and device telemetry:

| Column | Type | Modifiers | Description |
| :--- | :--- | :--- | :--- |
| `id` | bigint unsigned | Auto-increment, Primary Key | Session row ID |
| `session_token` | varchar(64) | Nullable | Cryptographic session tracker |
| `user_id` | bigint unsigned | Foreign Key -> `users(id)` | Session user |
| `world_id` | varchar(255) | Default `'world_1'` | Active world |
| `save_slot` | tinyint unsigned | Default `1` | Bound save slot |
| `current_checkpoint` | varchar(255) | Nullable | Latest recorded checkpoint anchor |
| `started_at` | timestamp | Not Nullable | Timestamp of session start |
| `ended_at` | timestamp | Nullable | Timestamp of session completion |
| `last_active_at` | timestamp | Nullable | Timestamp of latest heartbeat ping |
| `duration_seconds` | int unsigned | Default `0` | Active session duration |
| `xp_earned` | int unsigned | Default `0` | XP granted during session |
| `completed` | boolean | Default `false` | Clean completion flag |
| `device_info` | json | Nullable | Client platform, screen resolution |

---

## 3. REST API Endpoints

All game persistence endpoints are protected by Laravel Sanctum authentication (`auth:sanctum`):

### 3.1 `GET /api/game/state`
- **Query Params**: `world` (string, default `'world_1'`), `slot` (integer 1..3, default `1`)
- **Returns**: Active `PlayerProgress` record, active `GameSession` ID, session token, and player level/XP.

### 3.2 `POST /api/game/save`
- **Payload**:
  ```json
  {
    "world_id": "world_1",
    "save_slot": 1,
    "current_step": 4,
    "completed_objectives": ["obj_dial_1", "obj_dial_2"],
    "inventory": [{ "id": "fragment_1", "type": "fragment" }],
    "checkpoint_id": "courtyard_altar",
    "checkpoint_position": { "x": 0, "y": 1, "z": 6 },
    "playtime_increment": 25,
    "ending_selected": null,
    "story_journal": ["prologue_origin"],
    "campaign_completed": false
  }
  ```
- **Response**: `{ status: "success", save_slot: 1, progress: {...}, new_achievements: [...] }`

### 3.3 `GET /api/game/slots`
- **Returns**: Array of summaries for Slots 1, 2, and 3:
  - `slot_number`
  - `has_save` (boolean)
  - `active_world` & `active_world_title`
  - `current_mission` & `current_checkpoint`
  - `total_playtime_seconds` & `total_playtime_formatted`
  - `completion_percentage` (0 to 100%)
  - `campaign_completed` & `ending_selected`
  - `last_saved_at` (ISO timestamp)
  - `worlds`: array of per-world unlock, step, and completion metrics

### 3.4 `POST /api/game/slots/{slot}/copy`
- **Payload**: `{ "target_slot": 2 }`
- **Behavior**: Duplicates all world progress records from source slot into target slot. Replaces destination cleanly.

### 3.5 `DELETE /api/game/slots/{slot}`
- **Behavior**: Safely resets target slot records and terminates open sessions in that slot.

### 3.6 `POST /api/game/session/heartbeat`
- **Payload**: `{ "save_slot": 1, "world_id": "world_1", "checkpoint_id": "...", "playtime_increment": 20 }`
- **Behavior**: Updates session `last_active_at`, increments playtime, records checkpoint.

### 3.7 `GET /api/game/session/recover`
- **Returns**:
  ```json
  {
    "status": "success",
    "has_recoverable_session": true,
    "recovery": {
      "session_id": 18,
      "save_slot": 1,
      "world_id": "world_2",
      "world_title": "World 2: The Broken Present",
      "current_mission": "The Broken Present",
      "current_checkpoint": "highway_overlook",
      "current_step": 3,
      "playtime_seconds": 940,
      "last_active_at": "2026-11-27T10:14:22Z"
    }
  }
  ```

---

## 4. Offline Tolerant Synchronization Architecture

```mermaid
flowchart TD
    Trigger["Auto-Save / Checkpoint Event"] --> LocalSave["1. Write Immediate Local Snapshot<br/>(localStorage: aervyn_game_save_slot_X_world_Y)"]
    LocalSave --> TryPost{"2. POST /api/game/save"}
    TryPost -->|Success (200 OK)| StatusSaved["Status: Cloud Saved<br/>(Dispatch aervyn:save-status)"]
    TryPost -->|Network Interruption| OfflineQueue["3. Enqueue Payload into Offline Pool<br/>(localStorage: aervyn_offline_sync_queue)"]
    OfflineQueue --> StatusDelayed["Status: Save Delayed (Offline Local)<br/>(Dispatch aervyn:save-status)"]
    StatusDelayed --> OnlineEvent["4. Window 'online' Event Listener Triggered"]
    OnlineEvent --> FlushQueue["5. Flush All Queued Payloads to Cloud"]
    FlushQueue --> ClearQueue["6. Purge Offline Queue & Update Status to Saved"]
```

---

## 5. Security & Anti-Cheat Validation

1. **Step Progression Guard**: Server validates that `current_step` can never be skipped or decreased arbitrarily.
2. **World Completion Gate**: Players cannot complete a world or receive completion XP without fulfilling the required minimum step count (`min_step` check in `GameController::completeWorld`).
3. **Slot Isolation**: Queries always strictly isolate records by `user_id` and `save_slot`.
4. **Sanctum Authentication**: Only verified token bearers can write or modify game progress.
