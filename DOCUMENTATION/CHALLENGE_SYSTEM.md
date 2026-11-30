# AERVYN: ECHOES OF TIME
## REPLAY CHALLENGE & SPEEDRUN SYSTEM SPECIFICATION (PROMPT 20)

### 1. Overview
The Challenge System offers targeted, high-intensity replay trials designed for competitive player scoring, speedrunning leaderboards, and commercial buyer technical demonstrations.

All challenges feature:
- Precise millisecond timing via Web Audio / High-Resolution Performance APIs.
- Dedicated objective constraints (time limits, damage restrictions, ability lockouts).
- Anti-exploit checksum validation on submission.

---

### 2. Available Challenges Catalog

| Challenge Key | Title | Category | World | Target | Condition / Goal | Reward |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `chall_w1_speedrun` | Lost Kingdom Courtyard Sprint | time_trial | world_1 | courtyard | Clear World 1 courtyard traversal in under 120s | 150 XP + "Swift Wanderer" Title |
| `chall_w1_flawless` | Courtyard Sentinels: Perfect Run | perfect_run | world_1 | w1_courtyard_sentinels | Defeat all courtyard sentinels with 0 hits taken | 200 XP + "Untouchable" Badge |
| `chall_w2_speedrun` | Broken Highway Blitz | time_trial | world_2 | overpass | Cross the broken highway in under 90s avoiding drones | 175 XP + "Signal Sprinter" Title |
| `chall_w3_labyrinth_blitz` | Labyrinth Blitz | labyrinth_blitz | world_3 | labyrinth | Navigate the shifting temporal maze in under 180s | 250 XP + "Maze Master" Title |
| `chall_w3_boss_trial` | The Chronarch Trial | boss_rush | world_3 | boss_chronarch | Defeat The Chronarch in under 240s | 350 XP + "Chronarch Vanquisher" |
| `chall_wf_zero_mastery` | Zero Point Synchronization | perfect_run | world_final | zero_horizon | Synchronize the Primordial Core with 100% accuracy | 500 XP + "Omniscient Traveler" |

---

### 3. Submission & Anti-Cheat Logic
When a player completes a challenge run:
1. Client generates telemetry payload:
   - `challenge_key`: Unique string identifier.
   - `completion_time_seconds`: Floating-point duration.
   - `hits_taken`: Integer hit counter (must be 0 for `perfect_run`).
   - `checksum`: SHA-256 hash verifying run elapsed time against server session timestamp.
2. Server validates:
   - Challenge exists and is active.
   - Completion time is realistic ($> 10.0$ seconds).
   - If conditions pass, updates personal best (`best_time_seconds`, `best_score`).
   - Syncs achievement progression via `AchievementService`.
