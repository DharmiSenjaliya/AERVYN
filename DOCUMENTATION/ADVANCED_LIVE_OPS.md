# AERVYN: ECHOES OF TIME — Advanced Live Operations Engine (`v1.1.1`)

## Overview
Building cleanly on AERVYN's existing `v1.1.0` Live Ops foundation (`live_events`, `live_event_challenges`, `event_rewards`, `event_participants`, `player_event_progress`, `player_event_rewards`, `event_notifications`), **v1.1.1** introduces an **Advanced Live Operations Engine** designed to keep gameplay fresh long-term while strictly preserving the solo story campaign, Worlds 1–4, Dual Endings, and zero pay-to-win / zero RNG commercial ethics.

## Core Architecture Additions (`2026_12_01_300001_extend_advanced_live_ops_tables.php`)
- **Extended `live_events` & `live_event_challenges`:** Added `visibility` (`public`, `admin_preview`, `invite_only`), `priority`, `replay_policy` (`one_time`, `daily_repeatable`, `weekly_repeatable`, `unlimited`), `daily_xp_cap`, `weekly_xp_cap`, `event_xp_cap`, `min_player_level`, `required_world_id`, `cooldown_minutes`, `max_completions`, `challenge_xp_cap`, and `updated_by`.
- **8 Reusable Event Templates (`live_event_templates`):** Standardized presets across `exploration`, `combat`, `puzzle`, `time_trial`, `collection`, `survival`, `ability`, and `story`.
- **Free Deterministic Seasonal Progression Track (`live_seasons`, `live_season_levels`, `player_season_progress`):** Multi-level **Season 1: Convergence of Echoes** track (`max_level = 10`, `xp_per_level = 150`) with immutable post-season archives.
- **Chrono Tokens Ledger & Event Shop (`live_event_currency_transactions`, `live_event_shop_items`):** Auditable non-negative ledger (`EARN`, `SPEND`, `ADJUSTMENT`, `REFUND`, `EXPIRATION`) and published deterministic Event Shop catalog.
- **Automated UTC Scheduler (`ProcessLiveOpsLifecycle` / `live-ops:tick`):** Scheduled every minute in `backend/routes/console.php`.
- **Structured Audit Trail & Notification Preferences (`live_event_audit_logs`, `live_event_notification_preferences`):** Full before/after admin change history and granular player opt-in/out toggles.

## Modular Player UI (`frontend/src/components/live-ops/`)
Integrated directly into `/player/events` via `LiveOpsHub.jsx` with dedicated sub-sections (`LIVE NOW`, `UPCOMING`, `SEASON PROGRESS`, `EVENT SHOP`, `EVENT HISTORY`) backed by `EventCard`, `EventChallengeList`, `SeasonalProgress`, `RewardTrack`, `EventShop`, `EventLeaderboard`, `EventHistory`, `EventNotification`, and `EventCountdown`.
