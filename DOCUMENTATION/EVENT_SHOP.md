# AERVYN: ECHOES OF TIME — Deterministic Event Shop (`v1.1.1`)

## Overview
Players spend earned **Chrono Tokens** on deterministic cosmetics, badges, explorer titles, profile frames, and commemorative collectibles through `/api/live-events/shop` and the **EVENT SHOP** tab inside `/player/events`.

## Guarantees
- **Zero Loot Boxes / Zero RNG:** Every item lists its exact fixed `token_cost` and deterministic reward outcome before unlock.
- **Publish Control:** Only items with `is_published = true` and `is_active = true` within any optional `[starts_at, ends_at]` UTC window are purchasable (unpublished items reject with `404`).
- **Duplicate & Stock Protection:** `LiveEventProgressionService::purchaseShopItem()` locks both the item row (`lockForUpdate()`) and player ownership state inside a DB transaction, preventing double-purchases (`409`), enforcing `max_quantity` stock caps (`422`), and deducting Chrono Tokens atomically via `spendTokens()`.
- **Inventory & Profile Sync:** Purchased badges, cosmetics, and collectibles are saved into `PlayerProgress.inventory`, while titles and profile frames equip directly onto the player's profile.
