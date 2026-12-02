# AERVYN: ECHOES OF TIME — v1.2 Content Expansion Roadmap & Status Ledger

**Document Version:** `1.2.0 Framework`  
**Date:** December 2, 2026

---

## Clear Distinction Between Implemented vs. Planned Assets

| Component | Status | Notes |
|---|---|---|
| Relational Expansion DB Schema (`8` tables, migration `2026_12_02_100001`) | **IMPLEMENTED** | Migrated incrementally (`27/27 [Ran]`), non-destructive to `aervyn_db` |
| Backend Services (`ContentExpansionService`, `ExpansionAnalyticsService`, Telemetry allowlists) | **IMPLEMENTED** | Enforces FSM transitions, hashed puzzles, duplicate locks, flag allowlists, entitlements |
| REST APIs (`ExpansionContentController` + `AdminExpansionController`, `29` routes) | **IMPLEMENTED** | Protected via Sanctum, RBAC, rate limits, and feature flags |
| Feature Flags (`expansion_enabled`, `timeless_city_enabled`, `new_boss_enabled`, `new_missions_enabled`) | **IMPLEMENTED** | Seeded disabled (`false`) by default |
| Frontend Lazy Registry (`ContentRegistry.js`, `EchoesBeyondTimeManifest.js`, `TimelessCityScenePlaceholder.jsx`) | **IMPLEMENTED (Hook)** | Lazy-loaded `4.00 kB` R3F concept hook; zero bloat on core base campaign |
| Admin Studio (`/admin/expansions`) & Player Expansion Hub (`/player/expansions`) | **IMPLEMENTED** | White-label aware, mobile responsive, isolated preview + real analytics |
| Automated Backend Suite (`V12ContentExpansionFrameworkTest`) | **IMPLEMENTED** | Covers RBAC, visibility, versioning/rollback, entitlements, FSM, anti-cheat, base save safety |
| *AERVYN: ECHOES BEYOND TIME* Narrative Blueprint (`echoes_beyond_time`, Chapters 1–6) | **FRAMEWORK PREPARED** | Seeded in `in_development` state; hidden from players until authored & QA-published |
| Full 3D Production Art for *THE TIMELESS CITY* & *THE PARADOX WARDEN* Combat AI/Meshes | **PLANNED / PENDING PRODUCTION** | Custom 3D environment geometry, multi-phase boss combat rig, puzzles, VFX |
| Voice Acting, Original Music Score & Multi-Language Locale JSON Files | **NOT YET IMPLEMENTED** | `voice_ready_refs` and `localization_keys` hooks exist; no fake recordings created |
