# AERVYN: ECHOES OF TIME — Live Ops Challenge & Objective Engine (`v1.1.0`)

**Engine:** `App\Services\LiveOpsService`

---

## 1. Supported Challenge Categories & Difficulties
- **Categories:** `exploration`, `combat`, `puzzle`, `time`, `collection`, `story`, `survival`
- **Difficulty Tiers:** `easy`, `normal`, `hard`, `expert` (scaling targets, time limits, points, XP, and Chrono Token payouts cleanly)

## 2. Reusable Server-Authoritative Objective Types
| Objective Type | Trigger Source (Server-Verified) |
|---|---|
| `KILL` | `GameController::recordEncounterCompletion()` (clamped `1..10`) / verified active-session `POST /api/live-ops/actions` |
| `COLLECT` | `SideContentController::collectCollectible()` |
| `COMPLETE_MISSION` | `GameController::completeWorld()` |
| `COMPLETE_SIDE_MISSION` | `SideContentController::completeSideMission()` |
| `COMPLETE_PUZZLE` | `GameController::saveProgress()` verified `puzzle_states` diff |
| `DISCOVER_LOCATION` | `SideContentController::discoverSecret()` |
| `USE_ABILITY` | Verified active `GameSession` `ChronoAbilityManager` dispatch via `POST /api/live-ops/actions` |
| `DEFEAT_BOSS` | `GameController::recordEncounterCompletion()` (boss / Chronarch / warden encounters only) |
| `COMPLETE_TIME_TRIAL` | `SideContentController::submitChallenge()` |
| `SURVIVE` | `GameController::completeWorld()` |

## 3. Reset & Replay Rules
- **Daily (`reset_period = 'daily'`):** Evaluated under canonical UTC key `YYYY-MM-DD`. Yesterday's records remain in `player_event_progress` for historical retention analytics.
- **Weekly (`reset_period = 'weekly'`):** Evaluated under canonical ISO UTC week `YYYY-Www`.
- **Replay Policy:** Completed periods cannot be claimed twice (`409 Conflict`).
