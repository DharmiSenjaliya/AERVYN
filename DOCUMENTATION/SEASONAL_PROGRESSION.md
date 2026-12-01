# AERVYN: ECHOES OF TIME — Deterministic Seasonal Progression Track (`v1.1.1`)

## Overview
The **Seasonal Progression System** (`LiveSeason`, `LiveSeasonLevel`, `PlayerSeasonProgress`) provides an optional multi-level reward track synchronized with server UTC time and completely separate from main campaign progression.

## Ethics & Fair Play Guarantees
- **100% Free Single Track:** Zero paid season-pass tiers, zero paywalls, and zero RNG loot boxes.
- **Server-Calculated Event XP:** `LiveEventProgressionService::awardSeasonalXp()` validates active UTC season windows and respects event `daily_xp_cap` before computing deterministic level-ups.
- **Idempotent Claims:** `claimSeasonLevelReward()` uses `lockForUpdate()`, checks `current_level >= level`, prevents double claims with `HTTP 409 Conflict`, credits Chrono Tokens atomically, awards bonus XP, and saves earned Titles/Frames cleanly.
- **Immutable Season Archives:** Once a season reaches `completed` or `archived` (`is_immutable = true`), structural edits to its levels are blocked with `HTTP 422 Unprocessable Entity`.

## Active Season: Season 1 — Convergence of Echoes
- **Levels 1–10 (`150` Event XP per level):** Initiate Welcome Bonus, Rift Walker Badge, Chrono Cache (`50` Tokens), Title `Echo Seeker`, Stellar Conduit Frame, Relay Fragment Relic, Title `Anomaly Sentinel`, Chrono Reserve (`100` Tokens), Spectral Aura Theme, and Grand Master Frame & Title.
