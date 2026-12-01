# AERVYN: ECHOES OF TIME — Live Ops Verification & Anti-Cheat Report (`v1.1.0`)

**Test Suite:** `backend/tests/Feature/LiveOpsTest.php` + Full Regression (`php artisan test`) + Live Chrome Verification (`scratch/live_ops_smoke.mjs`)

---

## Verified Live Ops & Anti-Cheat Coverage
- **Event & Reward Lifecycle (`test_player_can_view_active_events_complete_objective_claim_once_and_redeem_token_vault`):** Verified UTC event fetch, premature claim rejection (`422`), server-verified objective completion, single reward grant, duplicate claim prevention (`409`), deterministic Chrono Token Vault exchange (`100` Tokens -> Badge + inventory integration), duplicate Vault prevention (`409`), and insufficient token balance check (`422`).
- **Anti-Cheat Enforcement (`test_anti_cheat_rejects_manipulated_progress_expired_and_future_events`):** Verified unauthenticated rejection (`401`), rejection (`422`) of huge progress (`delta = 999999`), negative progress (`delta = -5`), restricted client objectives (`DEFEAT_BOSS`), missing active `GameSession`, and expired past event windows.
- **Privacy & Redaction (`test_leaderboard_respects_privacy_and_hides_private_players`):** Verified hidden private players and absence of `email`/`password` keys in `/api/live-ops/events/{slug}/leaderboard`.
- **Admin Lifecycle (`test_admin_live_ops_lifecycle_validation_and_player_isolation`):** Verified `403` player block, draft creation, publishing block when `0` active challenges exist (`422`), and activation once challenge attached (`200`).

---

## v1.1.1 Advanced Live Ops Test Suite (`backend/tests/Feature/AdvancedLiveOpsTest.php`)
1. `test_event_templates_and_config_only_event_duplication`: Verified 8 templates, config-only draft duplication (`draft`, `admin_preview`), zero participant rows copied, and `EVENT_DUPLICATED` audit log.
2. `test_seasonal_progression_deterministic_xp_level_claim_and_immutable_season_lock`: Verified Event XP level-up (`150` XP/level), Level 1 & 2 deterministic claims (`200`), double claim block (`409`), unreached Level 10 block (`422`), and archived immutable season edit lock (`422`).
3. `test_currency_ledger_and_deterministic_event_shop_purchases`: Verified insufficient Chrono Tokens rejection (`422`), unpublished item rejection (`404`), `EARN`/`SPEND` atomic ledger rows in `live_event_currency_transactions`, and duplicate purchase prevention (`409`).
4. `test_eligibility_rules_and_server_side_anti_cheat_guards`: Verified level/world eligibility barrier (`403`), admin endpoint barrier (`403`), and forged client completion rejection (`422`).
5. `test_utc_lifecycle_scheduler_and_notification_preferences`: Verified `php artisan live-ops:tick` (`scheduled -> active` when `starts_at <= UTC` with active challenge; `active -> completed` when `ends_at < UTC`) and player notification preference persistence (`PUT /api/live-ops/notification-preferences`).
- **Live Chrome CDP QA (`scratch/live_advanced_ops_smoke.mjs`):** Verified `0px` horizontal overflow across `360x800`, `390x844`, `430x932`, `768x1024`, `1024x768`, `1366x768`, `1440x900`, `1920x1080`, all 5 `/player/events` sub-tabs, `/play` World 1 WebGL `<canvas>`, and `0` console errors.
