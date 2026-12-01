# AERVYN: ECHOES OF TIME — Event Rewards Architecture (`v1.1.1`)

## Multi-Channel Deterministic Rewards
AERVYN `v1.1.1` separates rewards cleanly across three deterministic, non-pay-to-win systems:
1. **Challenge Completion Claims (`/api/live-ops/challenges/{id}/claim` & `/api/live-events/{slug}/challenges/{id}/complete`):** Grants `points_reward`, Player `xp_reward`, Seasonal `Event XP`, and atomic `token_reward` once server state confirms `current_progress >= target_count`.
2. **Seasonal Progression Levels (`/api/live-season/levels/{level}/claim`):** Grants fixed level milestones (`chrono_tokens`, `xp_bonus`, `title`, `profile_frame`, `badge`, `collectible`, `cosmetic`).
3. **Chrono Token Vault & Event Shop (`/api/live-ops/rewards/{id}/redeem` & `/api/live-events/shop/{id}/purchase`):** Direct, transparent fixed-cost token exchanges with zero randomness.
