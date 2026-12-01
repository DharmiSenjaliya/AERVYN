# AERVYN: ECHOES OF TIME — Live Ops Security & Anti-Cheat Architecture (`v1.1.0`)

---

## Security & Integrity Controls Enforced
1. **Never Trust Client Progress or Rewards:**
   - `/api/live-ops/actions` allows only 3 scoped actions (`USE_ABILITY`, `SURVIVE`, `KILL`), caps `delta` strictly at `1..5`, requires an active uncompleted `GameSession` within 15 minutes, and is protected by rate limiting (`throttle:api`).
   - Negative numbers, huge progress values (`999999`), arbitrary reward amounts, and unverified objective types (`DEFEAT_BOSS`, etc.) are rejected (`422`).
2. **Authoritative UTC Windows:**
   - Events outside `status === 'active'` or outside `[starts_at, ends_at]` UTC boundaries reject both progress accrual and claims (`422`).
3. **Atomic Duplicate Prevention:**
   - Row locks (`lockForUpdate()`) + unique constraints `(challenge_id, user_id, period_key)` and `(user_id, reward_id)` guarantee duplicate reward claims and duplicate Vault redemptions return `409 Conflict`.
4. **Leaderboard & Admin Isolation:**
   - `PlayerPrivacySetting` hides users with `show_public_profile = false` or `show_leaderboard_profile = false` from public event leaderboards and never leaks `email` or `password`.
   - `/api/admin/live-ops/*` endpoints strictly enforce `AdminMiddleware` (`403` for ordinary players, `401` unauthenticated).
5. **v1.1.1 Advanced Anti-Cheat, Shop & Audit Protections (`LiveEventProgressionService`):**
   - `POST /api/live-events/{slug}/challenges/{challengeId}/complete` verifies active event status, eligibility (`min_player_level` / `required_world_id`), and `PlayerEventProgress.current_progress >= target_count`, ignoring forged XP or progress fields.
   - Unpublished Event Shop items (`is_published = false`) return `404`; out-of-stock or insufficient-token purchases return `422` without negative balances (`lockForUpdate()`); duplicate shop or season claims return `409 Conflict`.
   - Immutable archived seasons reject level edits (`422`), config-only event duplication excludes player state, and `LiveEventAuditLog` records admin mutations + currency movements.
