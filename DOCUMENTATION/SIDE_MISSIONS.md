# AERVYN: ECHOES OF TIME
## SIDE MISSION ARCHITECTURE SPECIFICATION (PROMPT 20)

### 1. Overview
The Side Mission system introduces 14 narrative-driven, non-linear quests designed to expand world lore, reward exploration, and provide alternate progression paths alongside the main 10-step story campaign.

All side missions are managed server-side via `SideMission` and `PlayerSideMission` models, ensuring anti-tamper objective verification and atomic XP payouts.

---

### 2. Side Missions Catalog by Timeline Epoch

#### World 1: The Lost Kingdom (The Past) — 4 Side Missions
1. **Echoes in the Stone (`w1_side_01`)**
   - **Type:** Investigation / Lore Discovery
   - **Giver:** Eloria — The Last Archivist
   - **Objectives:**
     1. Search the Western Colonnade for fractured runestones.
     2. Decipher the chronological inscription using your Chrono Key.
     3. Return the decoded cipher to Archivist Eloria.
   - **Reward:** 60 XP
   - **Location Hint:** Ancient crumbling archway near the west courtyard wall.

2. **The Forgotten Foundry (`w1_side_02`)**
   - **Type:** Puzzle / Environmental Repair
   - **Giver:** Automated Stone Foundry Golem
   - **Objectives:**
     1. Locate 2 slagged thermite crystals in the lower ravine.
     2. Align the heat conduits using the dial mechanism.
     3. Ignite the primordial kiln.
   - **Reward:** 80 XP
   - **Location Hint:** Sublevel beneath the castle waterfall drainage ditch.

3. **Restless Guardians (`w1_side_03`)**
   - **Type:** Combat / Elite Hunt
   - **Giver:** Courtyard Sentinel Memorial
   - **Objectives:**
     1. Hunt down 3 rogue corrupted sentinels patrolling the East Cliff.
     2. Recover their temporal power cores.
   - **Reward:** 100 XP
   - **Location Hint:** East cliffside overlook near the cascading waterfall.

4. **Archivist's Legacy (`w1_side_04`)**
   - **Type:** Fetch / Artifact Recovery
   - **Giver:** Eloria — The Last Archivist
   - **Objectives:**
     1. Retrieve the Master Annals from the high rampart watchtower.
     2. Restore the damaged seal.
   - **Reward:** 120 XP
   - **Location Hint:** Top floor of the highest collapsed castle turret.

---

#### World 2: The Broken Present (The Present) — 4 Side Missions
5. **Ghost Signals (`w2_side_01`)**
   - **Type:** Signal Tracing / Platforming
   - **Giver:** Kael — The Signal Survivor
   - **Objectives:**
     1. Calibrate Comm Antenna 1 on the collapsed highway overpass.
     2. Re-route emergency power at Substation Beta.
     3. Intercept the encrypted evacuation distress broadcast.
   - **Reward:** 85 XP
   - **Location Hint:** Exposed steel girders overlooking the shattered highway.

6. **Power Grid Restoration (`w2_side_02`)**
   - **Type:** Puzzle / Conduits
   - **Giver:** City Power Terminal
   - **Objectives:**
     1. Reroute power through 3 high-voltage breaker nodes without causing overload.
     2. Purge the feedback capacitor.
   - **Reward:** 95 XP
   - **Location Hint:** Utility access corridor behind the transit terminal.

7. **Drone Hunt Protocol (`w2_side_03`)**
   - **Type:** Combat / Elimination
   - **Giver:** Emergency Security Node
   - **Objectives:**
     1. Destroy 4 rogue patrol drones scanning the perimeter.
     2. Retrieve their surveillance flight recorders.
   - **Reward:** 110 XP
   - **Location Hint:** Hovering along the central ruined commercial boulevard.

8. **Survivor's Journal (`w2_side_04`)**
   - **Type:** Discovery / Lore
   - **Giver:** Abandoned Medical Shelter
   - **Objectives:**
     1. Find 3 scattered diary entries left by the city evacuation team.
     2. Deposit the records into the community memorial cache.
   - **Reward:** 130 XP
   - **Location Hint:** Sheltered underground subway concourse.

---

#### World 3: The Fractured Future (The Future) — 4 Side Missions
9. **Resonance Calibration (`w3_side_01`)**
   - **Type:** Temporal Calibration / Puzzle
   - **Giver:** Orion — The Future Witness
   - **Objectives:**
     1. Synchronize Phase Resonators Alpha, Beta, and Gamma within 60 seconds.
     2. Stabilize the harmonic nexus.
   - **Reward:** 120 XP
   - **Location Hint:** Floating islands suspended in the upper nebula.

10. **Labyrinth Scavenger (`w3_side_02`)**
    - **Type:** Navigation / Retrieval
    - **Giver:** Temporal Cartographer
    - **Objectives:**
      1. Navigate into the labyrinth's shifting temporal corridors.
      2. Retrieve 2 Quantum Flux Stabilizers from moving platforms.
    - **Reward:** 140 XP
    - **Location Hint:** Inside the shifting maze beneath the research spire.

11. **Void Hunter Trials (`w3_side_03`)**
    - **Type:** High-Difficulty Combat
    - **Giver:** Future Combat Terminal
    - **Objectives:**
      1. Defeat 3 elite Chrono Hunters within the high-energy arena.
      2. Survive without taking damage for 15 seconds.
    - **Reward:** 175 XP
    - **Location Hint:** Perimeter floating combat ring.

12. **The Witness's Archive (`w3_side_04`)**
    - **Type:** Lore Masterwork
    - **Giver:** Orion — The Future Witness
    - **Objectives:**
      1. Recompile 3 fragmented holographic databanks across the research spire.
      2. Unlock the classified Chronarch creation logs.
    - **Reward:** 200 XP
    - **Location Hint:** Apex observation deck of the Research Spire.

---

#### World 4: The Last Timeline (The Zero Horizon) — 2 Side Missions
13. **Echoes of Creation (`wf_side_01`)**
    - **Type:** Transcendence / Puzzle
    - **Giver:** Aethel — The Chronologist
    - **Objectives:**
      1. Attune the 3 primordial monoliths to past, present, and future frequencies.
      2. Channel pure temporal energy into the Zero Point Well.
    - **Reward:** 250 XP
    - **Location Hint:** The peripheral light bridges at the boundary of reality.

14. **The Final Paradox (`wf_side_02`)**
    - **Type:** Climax Challenge / Combat
    - **Giver:** The Timeless Core
    - **Objectives:**
      1. Defeat the Manifestation of Divergent Timelines.
      2. Seal the paradox tear before it swallows the horizon.
    - **Reward:** 300 XP
    - **Location Hint:** Center of the Primordial Synchronization Dais.

---

### 3. Client & Server Integration
- **Client Manager:** `SideMissionManager.js`
- **HUD Interface:** `SideMissionTracker.jsx` (docked HUD card + `[O]` Quest Log Modal).
- **Backend Controller:** `SideContentController.php`
- **Endpoints:**
  - `GET /api/player/side-missions`
  - `POST /api/player/side-missions/start`
  - `POST /api/player/side-missions/progress`
  - `POST /api/player/side-missions/complete`
