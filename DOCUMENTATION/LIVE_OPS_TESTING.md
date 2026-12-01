# AERVYN: ECHOES OF TIME — Live Ops Verification & Anti-Cheat Report (`v1.1.0`)

**Test Suite:** `backend/tests/Feature/LiveOpsTest.php` + Full Regression (`php artisan test`) + Live Chrome Verification (`scratch/live_ops_smoke.mjs`)

---

## Verified Live Ops & Anti-Cheat Coverage
- **Event & Reward Lifecycle (`test_player_can_view_active_events_complete_objective_claim_once_and_redeem_token_vault`):** Verified UTC event fetch, premature claim rejection (`422`), server-verified objective completion, single reward grant, duplicate claim prevention (`409`), deterministic Chrono Token Vault exchange (`100` Tokens -> Badge + inventory integration), duplicate Vault prevention (`409`), and insufficient token balance check (`422`).
- **Anti-Cheat Enforcement (`test_anti_cheat_rejects_manipulated_progress_expired_and_future_events`):** Verified unauthenticated rejection (`401`), rejection (`422`) of huge progress (`delta = 999999`), negative progress (`delta = -5`), restricted client objectives (`DEFEAT_BOSS`), missing active `GameSession`, and expired past event windows.
- **Privacy & Redaction (`test_leaderboard_respects_privacy_and_hides_private_players`):** Verified hidden private players and absence of `email`/`password` keys in `/api/live-ops/events/{slug}/leaderboard`.
- **Admin Lifecycle (`test_admin_live_ops_lifecycle_validation_and_player_isolation`):** Verified `403` player block, draft creation, publishing block when `0` active challenges exist (`422`), and activation once challenge attached (`200`).
