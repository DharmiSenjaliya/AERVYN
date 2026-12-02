# AERVYN: ECHOES OF TIME — v1.2 Content Expansion REST API Reference

**Base URL:** `/api` (`auth:sanctum` required unless marked Public; `admin` middleware required on `/admin/expansions/*`)

---

## 1. Public & Player Expansion Endpoints

| Method | Endpoint | Auth / Gate | Purpose |
|---|---|---|---|
| `GET` | `/config/expansion-announcements` | Public | Returns announcements ONLY for `published` modules when `feature_expansion_enabled` is true |
| `GET` | `/config/features` | Public | Includes `expansion_enabled`, `timeless_city_enabled`, `new_boss_enabled`, `new_missions_enabled` |
| `GET` | `/expansions/modules` | `auth:sanctum` + `maintenance` | Lists active published modules + caller entitlement summary |
| `GET` | `/expansions/modules/{moduleKey}` | `auth:sanctum` + `maintenance` + Entitlement | Returns published worlds, chapters, missions, sanitized entities (hashes removed), and caller `player_state` (`404` if draft/unreleased, `403` if unentitled) |
| `GET` | `/expansions/entitlements` | `auth:sanctum` | Lists caller's recorded entitlements |
| `GET` | `/expansions/state?module_key=&save_slot=1` | `auth:sanctum` + Entitlement | Returns slot-isolated expansion state (`schema_version: 1.2.0`) |
| `POST` | `/expansions/missions/{missionKey}/transition` | `auth:sanctum` + Entitlement + `new_missions_enabled` | Server-validated FSM mission transition (`422` on illegal transitions, `0` repeat XP on replay) |
| `POST` | `/expansions/puzzles/{puzzleKey}/attempt` | `auth:sanctum` + `throttle:auth` | Verifies SHA-256 hashed answer server-side; awards XP once only |
| `POST` | `/expansions/collectibles/{collectibleKey}/collect` | `auth:sanctum` | Duplicate-safe collectible unlock + verified achievement check |
| `POST` | `/expansions/flags/grant` | `auth:sanctum` + `throttle:auth` | Grants ONLY module-registered story flags (`422` for arbitrary strings) |

---

## 2. Admin Content Management Endpoints (`/api/admin/expansions/*`)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/admin/expansions/overview` | Full module, world, chapter, mission, entity, and enum registry |
| `POST` / `PUT` | `/admin/expansions/modules` (`/{id}`) | Create/update expansion module metadata |
| `POST` | `/admin/expansions/modules/{id}/status` | Transition status (`draft`..`archived`), set UTC schedule, cascade optionally, auto-snapshot |
| `GET` / `POST` | `/admin/expansions/modules/{id}/versions` | List / create immutable `content_module_versions` snapshots |
| `POST` | `/admin/expansions/modules/{id}/rollback/{versionId}` | Transactional rollback preserving historical snapshots |
| `GET` / `POST` | `/admin/expansions/modules/{id}/preview` (`-simulate`) | Isolated preview state (`is_preview_state = true`) |
| `POST` / `PUT` | `/admin/expansions/worlds`, `/chapters`, `/missions` | Manage expansion worlds, chapters, and mission definitions |
| `POST` / `PUT` / `DELETE` | `/admin/expansions/entities` | Manage NPCs, dialogue, cutscenes, enemies, bosses, puzzles, collectibles, achievements |
| `GET` / `POST` | `/admin/expansions/entitlements` (`/{id}/revoke`) | Grant or revoke player DLC/licensed entitlements |
| `GET` | `/admin/expansions/analytics` | Filtered real-data expansion participation, completions, puzzle failures, and boss ratios |
