# AERVYN: ECHOES OF TIME
## COLLECTIBLES & ENVIRONMENTAL SECRETS SPECIFICATION (PROMPT 20)

### 1. Overview
AERVYN features a deep multi-tier exploration architecture consisting of:
- **6 Collectible Categories:** Chrono Shards, Memory Fragments, Ancient Relics, Future Records, Timeline Echoes, and Secret Artifacts.
- **22 Procedurally Mounted 3D Pickups:** Real-time floating bob, axial rotation, proximity `[E]` interaction prompts, audio/visual pickup cues, and anti-duplication validation.
- **8 Environmental Secrets:** Hidden chambers, concealed alcoves, collapsed bunkers, and high vantage points with server-side discovery validation.

---

### 2. Collectibles Catalog (22 Items)

#### World 1: The Lost Kingdom (6 Collectibles)
| Key | Category | Name | Coordinates [x, y, z] | XP | Location Clue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `col_w1_shard_01` | chrono_shard | Sunken Fountain Shard | [7, 1.0, 5] | 30 | Resting in the basin of the overgrown courtyard fountain. |
| `col_w1_shard_02` | chrono_shard | Old Watchtower Shard | [-9, 2.5, -4] | 30 | Atop the broken spiral staircase of the west watchtower. |
| `col_w1_shard_03` | chrono_shard | Royal Garden Shard | [5, 1.0, -10] | 30 | Hidden behind overgrown rose hedges in the castle cloister. |
| `col_w1_shard_04` | chrono_shard | Cloister Arch Shard | [-6, 1.2, -15] | 30 | Underneath the carved archway near the great hall gates. |
| `col_w1_mem_01` | memory_fragment | Coronation Echo | [0, 1.0, 8] | 50 | Near the entrance pedestal where knights once gathered. |
| `col_w1_relic_01` | ancient_relic | Aethelgard Sigil | [8, 1.5, -14] | 75 | Entombed inside the ruined stone altar on the east cliff. |

#### World 2: The Broken Present (5 Collectibles)
| Key | Category | Name | Coordinates [x, y, z] | XP | Location Clue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `col_w2_shard_01` | chrono_shard | Ruined Overpass Shard | [-8, 3.2, 2] | 35 | Suspended above fractured steel girders on the highway. |
| `col_w2_shard_02` | chrono_shard | Sublevel Generator Shard | [11, 0.8, -12] | 35 | Hidden within the ventilation corridor of Substation Beta. |
| `col_w2_shard_03` | chrono_shard | Collapsed Highway Shard | [-5, 1.2, -22] | 35 | Wedged behind shattered concrete barricades near the tunnel. |
| `col_w2_mem_01` | memory_fragment | The Evacuation Order | [4, 1.0, 9] | 55 | Glowing holographic tablet in the central subway concourse. |
| `col_w2_relic_01` | ancient_relic | Prototype Chrono-Core | [-10, 1.2, -15] | 80 | Mounted inside the sealed secure research vault chamber. |

#### World 3: The Fractured Future (5 Collectibles)
| Key | Category | Name | Coordinates [x, y, z] | XP | Location Clue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `col_w3_shard_01` | chrono_shard | Spire Pinnacle Shard | [0, 16.5, -30] | 40 | Hovering at the highest exterior balcony of the Research Spire. |
| `col_w3_shard_02` | chrono_shard | Labyrinth Core Shard | [-12, 5.2, -6] | 40 | Center junction of the shifting time-dilation labyrinth. |
| `col_w3_shard_03` | chrono_shard | Nebula Verge Shard | [18, 5.2, 5] | 40 | Solitary floating island overlooking the dimensional vortex. |
| `col_w3_mem_01` | memory_fragment | The Final Warning | [2, 5.2, 14] | 60 | Left by Orion at the celestial arrival gateway. |
| `col_w3_rec_01` | future_record | The Chronarch Genesis | [-6, 12.5, -28] | 90 | Data crystalline matrix in the high archive observatory. |

#### World 4: The Last Timeline (6 Collectibles)
| Key | Category | Name | Coordinates [x, y, z] | XP | Location Clue |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `col_wf_secret_01` | secret_artifact | The Primeval Monolith | [0, 3.5, -28] | 150 | Hovering beyond the final dimensional decision threshold. |
| `col_wf_shard_01` | chrono_shard | Zero Point Shard Alpha | [-8, 1.5, 0] | 50 | Floating on the left perimeter bridge of the sanctuary. |
| `col_wf_shard_02` | chrono_shard | Zero Point Shard Beta | [8, 1.5, 0] | 50 | Floating on the right perimeter bridge of the sanctuary. |
| `col_wf_mem_01` | memory_fragment | The Origin Paradox | [0, 1.5, 6] | 100 | Translucent echo at the arrival threshold. |
| `col_wf_relic_01` | ancient_relic | The Timeless Chronometer | [0, 2.0, -18] | 125 | Embedded in the base of the Synchronization Dais. |
| `col_wf_echo_01` | timeline_echo | Echo of the First Traveler | [0, 2.5, -24] | 100 | Whispering resonance before the Primordial Chrono Core. |

---

### 3. Environmental Secrets (8 Secrets)

| Key | World | Title | Radius | XP | Location Hint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sec_w1_hidden_alcove` | world_1 | Hidden Waterfall Alcove | 2.8m | 75 | Behind the cascading waterfall along the eastern cliffside. |
| `sec_w1_vault_chamber` | world_1 | Sunken Crypt Entrance | 3.0m | 80 | Beneath the crumbling stone staircase in the southwest ruins. |
| `sec_w2_collapsed_bunker` | world_2 | Subway Station Alpha | 3.0m | 90 | Behind the blast door in the abandoned underground rail tunnel. |
| `sec_w2_vent_duct` | world_2 | Secure Research Vault | 3.0m | 95 | Crawlway behind the high-voltage substation transformer. |
| `sec_w3_floating_shrine` | world_3 | Floating Celestial Shrine | 3.2m | 120 | Remote detached island reached via temporary phase platform. |
| `sec_w3_spire_apex` | world_3 | Spire Upper Perch | 3.5m | 130 | Secret ledge directly above the Research Spire entry port. |
| `sec_wf_chronarch_vault` | world_final | Zero Point Void Sanctuary | 3.5m | 150 | Submerged platform beneath the central nexus bridge. |
| `sec_wf_sanctuary_apex` | world_final | The Ascendant Horizon | 4.0m | 200 | Transcendent observation ring above the Primordial Core. |

---

### 4. Anti-Tamper & Security Architecture
1. **Server-Side Verification:** The client sends an intent to collect or discover. The backend verifies player proximity and checks against `player_collectibles` and `player_secrets` unique constraint (`user_id` + `collectible_id` / `secret_id`).
2. **Atomic XP Award:** Upon valid first discovery, `PlayerProgressionService::addXp()` executes inside a database transaction and triggers automatic achievement unlocks via `AchievementService`.
3. **Subsequent Attempts:** Re-submitting an already discovered item returns `already_collected: true` and exactly 0 XP, preventing infinite XP farming or save duplication exploits.
