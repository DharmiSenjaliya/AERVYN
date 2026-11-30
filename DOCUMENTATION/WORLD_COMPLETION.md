# AERVYN: ECHOES OF TIME
## WORLD COMPLETION & MASTERY PERCENTAGE SPECIFICATION (PROMPT 20)

### 1. Calculation Formula
World completion percentages are computed entirely server-side in `SideContentController::worldCompletion()` to prevent client tampering.

Total world completion is weighted across 5 key categories:

$$\text{World Completion } (\%) = \left( \frac{\text{Completed Weights}}{\text{Total Available Weights}} \right) \times 100$$

#### Category Weighting Matrix:
1. **Main Campaign Missions (40% Weight):**
   - World 1: 10 Missions
   - World 2: 7 Missions
   - World 3: 7 Missions
   - World Final: 4 Missions
   - Total: 28 Campaign Steps

2. **Side Missions (25% Weight):**
   - World 1: 4 Side Missions
   - World 2: 4 Side Missions
   - World 3: 4 Side Missions
   - World Final: 2 Side Missions
   - Total: 14 Side Quests

3. **Chrono Shards & Artifacts (15% Weight):**
   - 22 Collectible items across all 4 worlds.

4. **Environmental Secrets (10% Weight):**
   - 8 Secret discovery triggers across all 4 worlds.

5. **Lore Fragments & Memory Echoes (10% Weight):**
   - Story codex entries and memory fragments.

---

### 2. Overall Campaign Mastery
$$\text{Overall Progress } (\%) = \frac{\sum_{w=1}^{4} \text{World } w \text{ Completion } (\%)}{4}$$

- **100% Mastery Rewards:**
  - Auto-unlocks the prestigious *"Master of the Continuum"* title.
  - Grants the *"Temporal Omniscience"* Achievement.
  - Unlocks the Golden Chrono Armor cosmetic shader.
  - Displays the 100% Golden Star badge on the Player Profile and Public Leaderboards.

---

### 3. API Contract
- **Endpoint:** `GET /api/player/world-completion`
- **Response Format:**
```json
{
  "success": true,
  "overall_completion_percentage": 78,
  "worlds": {
    "world_1": {
      "name": "The Lost Kingdom",
      "completion_percentage": 100,
      "main_missions": {"completed": 10, "total": 10},
      "side_missions": {"completed": 4, "total": 4},
      "collectibles": {"found": 6, "total": 6},
      "secrets": {"discovered": 2, "total": 2}
    },
    "world_2": { ... },
    "world_3": { ... },
    "world_final": { ... }
  }
}
```
