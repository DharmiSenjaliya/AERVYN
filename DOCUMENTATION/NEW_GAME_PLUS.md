# AERVYN: ECHOES OF TIME
## NEW GAME+ (NG+) ARCHITECTURE & SYSTEM DESIGN (PROMPT 20)

### 1. Architectural Philosophy
New Game+ in AERVYN: ECHOES OF TIME is built to provide hardcore players and commercial buyers with infinite endgame replayability, prestige cosmetics, and higher difficulty scaling while strictly safeguarding campaign progress.

---

### 2. Slot Isolation Architecture
- **Slot 1:** Reserved strictly for the original Standard Campaign save file.
- **Slot 2 & 3:** Reserved for alternate manual cloud branches.
- **Slot 4:** Dedicated New Game+ Continuum Container.
  - When NG+ is activated, the server clones persistent player progress into Slot 4.
  - Slot 1 remains completely untouched, allowing players to load back into their 100% completed world anytime.

---

### 3. What Carries Over vs. What Resets

#### Carried Over (Preserved)
- **All Unlocked Chrono Abilities:** Time Pulse, Chrono Dash, Chronostasis, Reality Anchor, Temporal Rewind, Chrono Shield, Temporal Surge, Phase Shift, Time Dilation.
- **Player XP & Level:** Current level, XP balance, progression unlocks.
- **Achievements & Badges:** All 37 story, combat, exploration, and replay achievements remain unlocked.
- **Cosmetic Skins & Visual Effects:** All character shaders, custom aura VFX, titles, and UI themes.
- **Story Journal & Codex Entries:** All discovered lore logs, world histories, and dialogue transcripts.
- **Accumulated Total Playtime:** Continuous telemetry across cycles.

#### Reset for NG+ Cycle
- **Story Campaign Progress:** World progression resets back to World 1: Step 1.
- **Checkpoints:** Set back to World 1 Entrance.
- **Missions & Objectives:** All 28 main missions and 14 side missions are re-lockable for fresh completion XP.
- **Story Flags & Dialogue States:** Reset to allow choosing alternate narrative branches and dual endings.
- **Puzzle Mechanisms:** Physical states reset to unsolved state.

---

### 4. Difficulty Scaling Modifier
Each NG+ cycle increases enemy and hazard parameters:
- **Cycle 1 (NG+1):**
  - Enemy Health: +35%
  - Enemy Attack Damage: +35%
  - Hazard Tick Frequency: +20%
  - XP Gain Modifier: +50% bonus on all completions
- **Subsequent Cycles (NG+2, NG+3...):**
  - Incremental +15% damage/HP per cycle up to Cycle 5 cap (+95% total modifier).

---

### 5. Backend Implementation
- **Table:** `new_game_plus_profiles`
- **Fields:**
  - `user_id`: Foreign key referencing players.
  - `save_slot`: Defaults to 4.
  - `cycle`: Current NG+ iteration (1, 2, 3...).
  - `carried_abilities`: JSON array of unlocked skills.
  - `carried_inventory`: JSON array of persistent gear and artifacts.
  - `carried_achievements`: JSON array of achievement IDs.
  - `difficulty_modifier`: Floating-point scalar (e.g. 1.35).
  - `worlds_completed_count`: Tracks full campaign clears in NG+.
- **Endpoints:**
  - `GET /api/player/ng-plus/status`
  - `POST /api/player/ng-plus/start`
