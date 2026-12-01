# AERVYN: ECHOES OF TIME — Abuse, Replay & Social Prevention (`v1.1.2`)

## Safeguards Implemented
- **Replay Attack Mitigation:** Database unique constraints `(challenge_id, user_id, period_key)`, `(user_id, reward_id)`, and `live_season_progress.claimed_levels` paired with row-level `lockForUpdate()` transactions reject duplicate challenge, season-level, Vault, and shop claims with `409 Conflict`.
- **Social Layer Controls:** `FriendController`, `BlockController`, `ChallengeController`, and `SocialReportController` verify `user_id !== target_id`, enforce active `blocked_players` barriers across requests and challenges, cap challenge scores, and allow admin `is_social_suspended` enforcement (`403`).
- **Advisory Anomaly Flags:** `AnalyticsService::detectAnomalies()` flags rapid Chrono Token gain (`> 2000/24h`) or telemetry request floods (`> 300/hr`) with `REVIEW`/`HIGH_RISK` indicators on `/admin/activity-logs` (`GET /api/admin/security/overview`) without auto-banning legitimate players.
- **Buyer Inquiry & Feedback Spam Guards:** Rate-limited (`throttle:auth` `10/min`), honeypot-protected inquiry forms, and sanitized feedback submission (`<= 2000` chars).
