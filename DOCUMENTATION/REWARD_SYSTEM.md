# AERVYN: ECHOES OF TIME — Live Ops Reward & Chrono Token Vault System (`v1.1.0`)

**Policy:** 100% Deterministic, Transparent, Zero Loot Boxes, Zero Gambling.

---

## 1. Dual Deterministic Progression Rewards
1. **Challenge Claim Rewards:**
   - Upon server-verified challenge completion (`completed_at !== null`), players claim exact listed `xp_reward`, `token_reward` (**Chrono Tokens**), and `points_reward` via `POST /api/live-ops/challenges/{challengeId}/claim`.
   - Double claims are blocked atomically via row lock (`409 Conflict`).
   - Claiming rewards automatically evaluates Live Ops Event Achievements (`chrono_eclipse_participant`, `chrono_eclipse_master`, `temporal_explorer_live`, `anomaly_hunter_live`, `time_trialist_live`).
2. **Chrono Token Vault (`event_rewards`):**
   - `100` Tokens -> *Eclipse Sentinel Emblem* (Badge + 100 XP + Inventory integration)
   - `250` Tokens -> *Title: Chrono Eclipse Weaver* (`active_title` + 150 XP)
   - `500` Tokens -> *Cosmetic Frame: Prismatic Horizon* (`active_frame` + 250 XP)
   - Every Vault exchange checks token balance atomically inside `DB::transaction()` and stores unique ownership in `player_event_rewards`.
