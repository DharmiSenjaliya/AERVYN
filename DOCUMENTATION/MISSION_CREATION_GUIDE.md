# AERVYN: ECHOES OF TIME — Mission Creation & State Engine Guide (`v1.2`)

**Applies To:** `ExpansionMission`, `ContentExpansionService::transitionMission`, `ContentRegistry::canTransitionMission`

---

## 1. Supported Mission & Objective Types

- **Mission Types (`ExpansionMission::MISSION_TYPES`):** `main`, `side`, `optional`.
- **Objective Types (`ExpansionMission::OBJECTIVE_TYPES`):** `reach_location`, `interact`, `collect`, `defeat`, `escort`, `investigate`, `solve_puzzle`, `activate`, `survive`, `protect`, `deliver`, `discover`, `trigger_event`.

---

## 2. Server-Authoritative Mission State Machine

Both frontend (`ContentRegistry.js`) and backend (`ContentExpansionService.php`) enforce the exact legal finite-state transition map:

```text
locked ──(story flags met)──▶ available ──▶ active ──▶ objective_in_progress ──▶ objective_complete ──▶ mission_complete
                                               │               │                         │                    │
                                               ▼               ▼                         ▼                    ▼
                                            failed / abandoned ──(retry)──▶ available / active            replayable ──▶ active
```

- Direct jumps (e.g., `available -> mission_complete` or `locked -> active` without prerequisite `required_flags`) are **rejected with HTTP `422`**.
- **Anti-XP-Farming Guard:** `boss_attempts['_completed_missions']` records completed mission keys per save slot; replaying a `replayable` mission awards **`0` repeat XP** on second completion.
- Mission completions grant allowlisted `grant_flags_on_complete` and automatically run `evaluateVerifiedAchievements()`.
