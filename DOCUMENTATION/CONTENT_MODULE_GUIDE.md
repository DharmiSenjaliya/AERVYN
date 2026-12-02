# AERVYN: ECHOES OF TIME — Content Module Guide (`v1.2`)

**Applies To:** `ContentModule`, `AdminExpansionController`, `/admin/expansions`

---

## 1. Module Lifecycle Statuses

Every `content_modules` record moves through explicit governance states:

- **`draft`**: Initial authoring workspace; visible only in Admin Studio and Isolated Preview.
- **`in_development`**: Active framework/blueprint construction (default status of seeded `echoes_beyond_time`).
- **`qa`**: Ready for internal QA verification using `/api/admin/expansions/modules/{id}/preview`.
- **`scheduled`**: Queued with UTC `publish_at` / `unpublish_at` release bounds.
- **`published`**: Visible to authorized players once `publish_at <= now < unpublish_at` AND bound `feature_flag_key` is enabled.
- **`unpublished`**: Temporarily pulled from player visibility without erasing saves or entities.
- **`archived`**: Retired permanently from active promotion.

---

## 2. Supported Content Types (`ContentModule::CONTENT_TYPES`)

`story_expansion`, `new_world`, `new_chapter`, `side_story`, `side_mission_pack`, `character_pack`, `puzzle_pack`, `challenge_pack`, `seasonal_story`, `special_event`, `cosmetic_content`, `free_content_update`, `optional_dlc`.

---

## 3. Supported Access Models (`ContentModule::ACCESS_MODELS`)

- **`free` / `included`**: Automatically accessible to all authenticated players once published.
- **`licensed` / `optional_dlc`**: Requires an active `PlayerContentEntitlement` record (`status = 'active'`, un-expired).
- **`temporarily_unavailable` / `scheduled` / `archived`**: Fails closed (`403` entitlement block) regardless of historical ownership until restored.

---

## 4. Safe Authoring Workflow

1. Create module via `POST /api/admin/expansions/modules` (`status: draft`).
2. Attach Worlds, Chapters, Missions, and Entities (`npc`, `dialogue`, `puzzle`, `collectible`, `boss`, `achievement`).
3. Verify using Isolated Preview (`GET /api/admin/expansions/modules/{id}/preview`) — `is_preview_state = true` keeps real player data pristine.
4. Create named version snapshot (`POST /api/admin/expansions/modules/{id}/versions`).
5. Enable required feature flags (`expansion_enabled`, etc.) and transition status cleanly via `/status`.
