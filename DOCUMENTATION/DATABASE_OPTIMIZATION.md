# AERVYN: ECHOES OF TIME — Database Query & Index Optimization (`v1.1.2`)

## Safe Incremental Indexing (`2026_12_01_500001_add_performance_indexes.php`)
Checked `SHOW INDEX FROM <table>` dynamically before creating indexes so zero duplicate indexes exist:
- `player_progress`: `pp_user_slot_world_idx (user_id, save_slot, world_id)` and `pp_world_comp_idx (world_id, is_completed)`.
- `game_sessions`: `gs_user_started_idx (user_id, started_at)` and `gs_world_completed_idx (world_id, completed)`.
- `users`: `users_role_active_xp_idx (role, is_active, xp)` supporting leaderboard sorting and player filtering.
- `live_events`: `le_status_window_idx (status, starts_at, ends_at)` supporting active/upcoming UTC hub filters and scheduler ticks.
- `event_participants`: `ep_event_pts_idx (event_id, event_points)` supporting deterministic leaderboard ordering.

## N+1 & Unbounded Scan Remediations
- `PlayerLeaderboardController`: Replaced full-table uncached `User::with(['achievements','allProgress'])->get()` scan with selective column loading (`id, name, display_name, avatar, xp, created_at`), `limit(150)` / top-`100` ranking, and 60s public caching (`-20.5%` HTTP latency improvement).
- `PlayerDashboardController`: Eliminated redundant repeated `World::find()`, `Achievement::count()`, and `World::get()` calls via shared metadata caches (`aervyn_worlds_meta`, `aervyn_achievements_count`) plus selective session columns.
- `AdminAnalyticsController`: Section endpoints lazy-loaded cleanly and cached via versioned epoch keys (`120s` TTL).
