# AERVYN: ECHOES OF TIME — NPC, Dialogue & Cutscene Content Guide (`v1.2`)

**Applies To:** `ExpansionEntity` (`entity_type = npc | dialogue | cutscene`), `ExpansionContentController::grantStoryFlag`

---

## 1. Reusable Character Architecture

Characters live in `expansion_entities` (`entity_type = 'npc'`) and define:
- `entity_key`, `title` (e.g., `the_timekeeper`), `description`, `world_id`
- `config_payload`: `role`, `timeline`, `portrait_ref`, `dialogue_tree_key`, `story_flags`
- `voice_ready_refs`: `{ "voice_pipeline_ready": true, "audio_asset_status": "pending_recording" }` (zero fabricated voice audio files)
- `localization_keys`: translation lookup pointers decoupled from engine logic

## 2. Branching Dialogue Trees & Flag Security

`entity_type = 'dialogue'` entries hold:
- `branches[]` with `id`, optional `condition_flag`, `text`, and optional `consequence_flag`
- `repeatable`, `subtitle_supported`, `skippable` metadata

**Story Flag Integrity:** Clients calling `POST /api/expansions/flags/grant` can ONLY grant flags explicitly declared in published `dialogue`, `cutscene`, or `npc` config payloads for that module. Unregistered flags are rejected with HTTP `422`.

## 3. Seeded Concept Cast (`in_development` — Voice Pending)
- `the_timekeeper` (*THE TIMEKEEPER*)
- `the_silent_cartographer` (*THE SILENT CARTOGRAPHER*)
- `the_memory_warden` (*THE MEMORY WARDEN*)
- `the_paradox_child` (*THE PARADOX CHILD*)
- `the_last_observer` (*THE LAST OBSERVER*)
