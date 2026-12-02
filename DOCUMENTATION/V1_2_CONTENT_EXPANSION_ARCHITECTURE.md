# AERVYN: ECHOES OF TIME — v1.2 Content Expansion Architecture

**Document Version:** `1.2.0 Framework`  
**Audit & Implementation Date:** December 2, 2026  
**Official Brand Identity:** **AERVYN: ECHOES OF TIME** (*CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.*)  
**Design Principle:** *Expand the universe safely through modular registries and server-authoritative data without altering the immutable v1.0 / v1.1 core campaign.*

---

## 1. Core vs. Expansion Separation

The v1.2 architecture establishes a strict structural boundary between the shipped core game and future downloadable or free updates:

| Layer | Scope | Implementation Status | Isolation Mechanism |
|---|---|---|---|
| **Core Game (`v1.0` / `v1.1.2`)** | Worlds 1–4 (`world_1`..`world_final`), base missions, Chronarch boss, dual endings (`ending_a`, `ending_b`), `player_progress` slots 1–4, base achievements, Social Hub, Live Ops | **Shipped & Preserved** | `CORE_CAMPAIGN_WORLDS` in `ContentRegistry.js` + existing `GameController` endpoints |
| **v1.2 Content Expansion Framework** | Normalized `content_modules`, `content_module_versions`, `expansion_worlds`, `expansion_chapters`, `expansion_missions`, `expansion_entities`, `player_content_entitlements`, `player_expansion_states`, lazy scene loader hooks, Admin Expansion Studio, Player Expansions Hub, Analytics | **Implemented (`v1.2.0 Framework`)** | Additive migration `2026_12_02_100001`, `/api/expansions/*` & `/api/admin/expansions/*`, `React.lazy` routes & scenes |
| **Future Expansion Content (`Echoes Beyond Time`)** | Narrative concept blueprint: `echoes_beyond_time`, world `THE TIMELESS CITY`, Chapters 1–6, 5 voice-ready NPC concepts, boss concept `THE PARADOX WARDEN`, 3 starter missions, sample puzzle/collectible/achievement rules | **Framework Concept Prepared (`status: in_development`, feature flags `false`)** | Hidden from players until Admin QA QA/Publishes and enables feature flags |

---

## 2. Modular Entity Hierarchy

```text
ContentModule (echoes_beyond_time)
 ├── ContentModuleVersion (immutable snapshots + safe rollback)
 ├── Feature Flag Gate (feature_expansion_enabled)
 ├── Access Model & PlayerContentEntitlement (free / included / licensed / optional_dlc)
 ├── ExpansionWorld (THE TIMELESS CITY + audio/lighting/weather JSON profiles)
 │    ├── ExpansionChapter (Chapter 1..6 + prerequisite/completion story flags)
 │    └── ExpansionMission (main / side / optional + 13 objective types + FSM transitions)
 ├── ExpansionEntity Registry
 │    ├── npc (voice-ready asset pointers, dialogue links)
 │    ├── dialogue (branch conditions, consequence flags, repeatable/skippable)
 │    ├── cutscene (camera/animation/VFX descriptors)
 │    ├── enemy (data-driven HP/damage/aggro/weakness)
 │    ├── boss (multi-phase patterns & hazard descriptors)
 │    ├── puzzle (SHA-256 hashed server-validated answers; stripped from client GETs)
 │    ├── collectible (category discovery + duplicate-prevention)
 │    ├── achievement (backend flag/count verified unlocks)
 │    └── localization_bundle (i18n translation keys)
 └── PlayerExpansionState (slot 1..4 isolated + is_preview_state sandbox isolation)
```

---

## 3. Security, Performance & White-Label Guarantees

- **Zero Core Bundle Bloat:** `ExpansionsPage` (`12.10 kB`), `AdminExpansionsPage` (`20.64 kB`), and `TimelessCityScenePlaceholder` (`4.00 kB`) are dynamically imported via `React.lazy`, keeping base game chunks unaffected.
- **Fail-Closed Player Visibility:** `draft`, `in_development`, `qa`, `scheduled`, `unpublished`, and `archived` modules return `404` on `/api/expansions/modules/{key}` and never appear in `/api/expansions/modules` or `/api/config/expansion-announcements`.
- **White-Label Inheritance:** Expansion scenes, Player Hub cards, and Admin previews consume `BrandingContext` (`primary_color`, `accent_color`, `product_name`, `logo_url`), never hardcoding AERVYN strings over white-label overrides.
- **No Gambling / No Hardcoded Payments:** No randomized paid rewards or loot boxes exist; entitlement checking is decoupled from external billing gateways (`PlayerContentEntitlement`).
