# AERVYN: ECHOES OF TIME — Controlled Load Testing Plan (`v1.1.2`)

## Tooling & Safety Policy
- **Harness:** Zero-dependency Node.js concurrent Fetch/Performance runner (`scratch/load_test_harness.mjs`) utilizing dedicated temporary player & admin test accounts (auto-cleaned on exit) against local staging (`127.0.0.1:8000`). Production environments are never targeted without explicit authorization.
- **Preserved Protections:** All auth, validation, and rate limits (`auth: 10/min`, `api: 120/min`) remained active during testing.

## Scenarios Covered (`A–F`)
- **Scenario A (Authentication / Session):** Protected token/user checks (`load_u1..5`).
- **Scenario B (Player Dashboard):** `GET /api/player/dashboard`, `GET /api/player/leaderboard` (`10` VUs).
- **Scenario C (Game Saves):** `POST /api/game/save` (`10` VUs across 5 isolated player accounts).
- **Scenario D (Live Ops Hub):** `GET /api/live-ops/events` (`25` VUs).
- **Scenario E (Admin Analytics):** `GET /api/admin/analytics?range=30d` (`10` VUs).
- **Scenario F (Buyer Showcase / Scaling & Spike):** `GET /api/buyer-demo/sample-data` (`5` VUs), `GET /api/config/branding` (`50` VUs concurrency ramp), and `5 -> 35 -> 5` VUs burst spike test on `GET /api/config/product-content`.
