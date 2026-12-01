# AERVYN: ECHOES OF TIME — Gameplay, Funnel, World & Boss Analytics (`v1.1.2`)

## 8-Stage Player Progression Funnel (`GameplayAnalyticsService::getPlayerFunnel()`)
Tracks player counts, step conversion %, overall conversion %, and drop-off % across:
`Registered -> First Login -> Started Game -> Completed World 1 -> Completed World 2 -> Completed World 3 -> Reached Final Chapter -> Completed Ending`.

## World, Mission & Puzzle Diagnostics
- **Worlds 1–4 (`THE LOST KINGDOM`, `THE BROKEN PRESENT`, `THE FRACTURED FUTURE`, `THE LAST TIMELINE`):** Sessions, distinct players, completions, completion %, drop-off %, avg playtime, deaths, mission failures, collectibles, secrets, side quests, and boss attempts. Automatically identifies the highest drop-off world without altering difficulty.
- **Missions & Puzzles:** Completion and stall counts per step, puzzle solve/fail/retry metrics, and advisory `"Review Flag"` when `started >= 3 && solve_rate < 40%`.

## Dedicated Boss Analytics: THE CHRONARCH
Tracks `BOSS_STARTED`, `BOSS_PHASE_1`, `BOSS_PHASE_2`, `BOSS_PHASE_3`, `BOSS_DEFEATED`, `PLAYER_DEATH`, `BOSS_RETRY`, defeat rate %, and average `completion_seconds` strictly from observed gameplay telemetry.

## Achievements, Collectibles & Admin Secrets
- Real unlock rates & rarity classifications (`Common`, `Uncommon`, `Rare`, `Unclaimed`).
- Category-grouped collectible discovery rates (`Chrono Shards`, `Memory Fragments`, `Ancient Relics`, `Future Records`, `Timeline Echoes`, `Secret Artifacts`).
- Secrets discovery metrics exposed strictly inside `/admin/analytics` (`section/gameplay`) so unfound secrets are never revealed to regular players.
