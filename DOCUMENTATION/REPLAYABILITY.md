# AERVYN: ECHOES OF TIME
## REPLAYABILITY SUITE ARCHITECTURE (PROMPT 20)

### 1. Executive Summary
AERVYN: ECHOES OF TIME provides a comprehensive replayability suite designed for commercial retention, speedrunning communities, high-skill challenges, and narrative exploration without risking player campaign state integrity.

The system is accessed via:
- Keybind: `[R]` (when paused or in launcher/menu)
- In-Game HUD: Top-right Replay button
- Pause Menu: **Replay Protocols & Trials [R]**
- Main Menu: **Replay Protocols & Trials**
- Dedicated Modal: `ReplayMenuModal.jsx`

---

### 2. Core Replayability Modules

#### A. Story Mission Replay
Allows players who have completed a world or checkpoint to re-experience any of the 28 campaign missions (World 1: 10, World 2: 7, World 3: 7, World Final: 4).
- **Non-Destructive State:** When a mission replay starts, the server sets `replay_mode = true` and records `active_replay_mission = mission_key`. The player's main checkpoint and story choices are completely shielded in Slot 1.
- **Score & Time Tracking:** Measures clear time, hits taken, and abilities utilized.

#### B. Boss Replay — The Chronarch Trials
Direct access to high-intensity boss encounters:
1. **The Chronarch: Standard Protocol**
   - Base difficulty, 1,000 HP, 3 combat phases (Overload, Quantum Duplication, Reality Rip).
2. **The Chronarch: Hardcore Continuum**
   - +35% enemy attack speed, +50% enemy damage, reduced ability invulnerability frames, and instant phase transitions.
- **Trial Rewards:** Unlocks special player titles (*"Chronarch Slayer"*, *"Defier of Time"*), XP bonuses, and global leaderboard placement.

#### C. Cinematic Vault (Cutscene Replayer)
Archive of all cinematic story cutscenes with dual-ending playback:
- World 1: *"Arrival in antiquity"*, *"The Archivist's Warning"*
- World 2: *"Ruins of Tomorrow"*, *"The Broken Metropolis"*
- World 3: *"The Celestial Labyrinth"*, *"Encounter with the Chronarch"*
- World Final: *"The Zero Horizon"*, *"The Final Decision"*
- Dual Endings:
  - **Ending A:** *Timeline Restored* (Linear continuum stabilized, temporal rifts sealed).
  - **Ending B:** *Timeline Fractured* (Free-will divergence, infinite branching realms).

#### D. Replay Speedrun & Combat Challenges
1. **Lost Kingdom Time Trial (`chall_w1_speedrun`)**
   - Clear World 1 courtyard traversal within 120 seconds.
2. **Courtyard Sentinels: Perfect Run (`chall_w1_flawless`)**
   - Defeat all sentinels in World 1 without taking a single hit of damage.
3. **Broken Highway Sprint (`chall_w2_speedrun`)**
   - Traverse the broken overpass in under 90 seconds while dodging security drones.
4. **Labyrinth Blitz (`chall_w3_labyrinth_blitz`)**
   - Solve and clear the shifting temporal labyrinth in under 180 seconds.
5. **The Chronarch Trial (`chall_w3_boss_trial`)**
   - Defeat The Chronarch in under 240 seconds.
6. **Zero Point Mastery (`chall_wf_zero_mastery`)**
   - Complete the Primordial Synchronization with 100% accuracy.

---

### 3. API Contract & Endpoints
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/player/replay-data` | GET | Returns available replayable missions, bosses, cinematics, and challenge history. |
| `/api/player/challenges` | GET | Lists all active and completed challenges with user personal bests. |
| `/api/player/challenges/submit` | POST | Submits completion time, score, and anti-cheat checksum for verification. |
