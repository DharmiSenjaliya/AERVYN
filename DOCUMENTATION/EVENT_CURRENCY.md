# AERVYN: ECHOES OF TIME — Event Currency Ledger (`Chrono Tokens`)

## Overview
**Chrono Tokens** (`users.chrono_tokens`) serve as AERVYN's dedicated non-monetized Live Ops reward currency, earned solely through verified challenge completions and seasonal progression milestones.

## Audit Ledger (`live_event_currency_transactions`)
Every currency movement goes through atomic row-locked transactions in `LiveEventProgressionService::creditTokens()` and `spendTokens()` and records:
- `user_id`, `event_id`
- `amount` (positive integer for `EARN`, negative integer for `SPEND`)
- `balance_after` (guaranteed `>= 0` via `lockForUpdate()` validation before deduction)
- `transaction_type` (`EARN`, `SPEND`, `ADJUSTMENT`, `REFUND`, `EXPIRATION`)
- `source` & `reference_id` (e.g., `CHALLENGE_REWARD`, `season_level_2`, `shop_purchase:shop_badge_eclipse_watch`)
- `created_at` (UTC timestamp)

Players can inspect their live transaction ledger in `/player/events` -> **EVENT HISTORY**.
