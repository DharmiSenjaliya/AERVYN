# AERVYN: ECHOES OF TIME — Puzzle, Enemy, Boss & Collectible Content Guide (`v1.2`)

**Applies To:** `ExpansionEntity` (`puzzle`, `enemy`, `boss`, `collectible`, `achievement`)

---

## 1. Server-Validated Puzzles (`puzzle`)

Supported puzzle archetypes:
- `symbol_matching`, `time_sequence`, `memory_pattern`, `temporal_alignment`, `object_placement`, `environmental_activation`, `timeline_switching`, `multi_step_puzzle`, `npc_clue_puzzle`.

When an Admin creates or updates a `puzzle` with `config_payload.expected_solution`:
- `AdminExpansionController` automatically hashes the answer with SHA-256 into `solution_hash` and discards plaintext `expected_solution`.
- `ContentExpansionService::sanitizeEntityForPlayer()` strips `solution_hash` from all player `GET` responses.
- Solutions are checked strictly server-side via `POST /api/expansions/puzzles/{puzzleKey}/attempt`, awarding completion XP **once only**.

---

## 2. Collectible Categories & Anti-Duplicate Protection (`collectible`)

Seeded expansion collectible categories:
- **Lost Timeline Pages**, **Echo Crystals**, **Forgotten Memories**, **Timekeeper Seals**, **Paradox Fragments**.
- `POST /api/expansions/collectibles/{collectibleKey}/collect` executes inside `DB::transaction()` with row locking (`lockForUpdate()`), returning `already_collected: true` and `xp_awarded: 0` on repeat calls.

---

## 3. Data-Driven Enemies & Multi-Phase Boss Blueprints (`enemy`, `boss`)

- `enemy`: `health`, `damage`, `speed`, `detection_range`, `attack_range`, `weakness`, `resistance`, `xp_reward`.
- `boss` (Blueprint: **THE PARADOX WARDEN**, `implementation_stage: framework_only`): defines phase HP thresholds (`1.0`, `0.6`, `0.25`), attack patterns, arena hazards, and victory story flags (`exp_tc_paradox_warden_defeated`).
- Achievements (`exp_ach_*`) evaluate server-side against earned `story_flags` / collectible/puzzle counts — never unlocked directly from client requests.
