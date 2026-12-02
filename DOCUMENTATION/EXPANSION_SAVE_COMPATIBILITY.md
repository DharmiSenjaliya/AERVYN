# AERVYN: ECHOES OF TIME — Expansion Save Compatibility Specification (`v1.2`)

**Applies To:** `PlayerProgress` (`v1.0`/`v1.1.2`), `PlayerExpansionState` (`schema_version = 1.2.0`)

---

## 1. Existing Save -> v1.2 Upgrade Guarantee

Base game saves stored in `player_progress` (Manual Slots `1–3` + NG+ Slot `4`) are **never destructively modified** by v1.2 migrations or expansion actions:
- Campaign progress (`world_1`..`world_final`), `inventory`, `achievements`, `player_collectibles`, `ending_selected`, `player_profile`, and `friendships` remain untouched.
- Optional expansion progress lives in `player_expansion_states`, keyed cleanly by `(user_id, save_slot, module_id, is_preview_state)`.

## 2. Isolated Preview Protection

Admin preview checks run exclusively with `is_preview_state = true`. Simulated mission transitions, collectibles, and puzzle solves never award XP to `users.xp` or alter live player slots (`is_preview_state = false`).

## 3. Forward Compatibility (`1.2.0` -> Future Versions)

- Every `player_expansion_states` record tracks explicit `schema_version` (`'1.2.0'`), enabling future incremental data upgraders without wiping saves.
- Expansion XP feeds safely through `User::addXp()` while keeping `expansion_xp` tracked per module for isolated analytics.
