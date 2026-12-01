# AERVYN: ECHOES OF TIME — Live Operations System Architecture (`v1.1.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Version:** `1.1.0`  
**Canonical Timezone:** **UTC** (`now('UTC')` authoritative server clock across all event windows, daily/weekly resets, and countdown endpoints).

---

## 1. Non-Intrusive Design Principle
- The core single-player story campaign (**World 1**, **World 2**, **World 3**, **Final Chapter**, **Ending A**, **Ending B**) remains completely untouched and playable without participating in Live Operations.
- All Live Ops evaluations run asynchronously/additively behind `LiveOpsService::recordVerifiedAction(...)` with failure isolation so event downtime or feature toggles can never corrupt core progression.

## 2. Database Tables (`2026_12_01_200001_create_live_ops_tables.php`)
- `live_events`: Seasonal/Daily/Weekly/Special/Community events (`draft -> scheduled -> active -> paused -> completed -> archived`), UTC windows (`starts_at`, `ends_at`), reset rules, optional gameplay modifiers (`double_xp`, `chrono_energy_boost`).
- `live_event_challenges`: Categorized directives linked to events (`objective_type`, `difficulty`, `target_count`, deterministic `xp_reward` / `token_reward` / `points_reward`).
- `event_participants`: Unique `(event_id, user_id)` aggregate score, cleared count, and best speed time.
- `player_event_progress`: Unique `(challenge_id, user_id, period_key)` preserving historical completion records across UTC daily (`YYYY-MM-DD`) and weekly (`YYYY-Www`) resets while eliminating duplicate completions or double claims.
- `event_rewards` & `player_event_rewards`: Deterministic Chrono Token Vault rewards and unique ownership tracking.
- `event_notifications`: Per-player milestones and Admin event broadcasts.
