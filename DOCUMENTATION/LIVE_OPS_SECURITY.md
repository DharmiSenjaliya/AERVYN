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
