# AERVYN: ECHOES OF TIME — Analytics Admin Dashboard Guide (`v1.1.2`)

## Lazy-Loaded Sections (`/admin/analytics`)
To keep queries fast and prevent simultaneous request floods, `/admin/analytics` loads **Overview & Health** initially and fetches deep sections on demand:
1. **Overview & Health:** DAU (Today UTC), WAU, MAU, session averages, world popularity, Dual Endings split, save health, commercial demo funnel, and explicit Small Sample Notice when `< 5` players or `< 3` sessions.
2. **Retention & Cohorts:** Toggle `Daily`, `Weekly`, or `Monthly` and group by `registration`, `first_gameplay`, `first_world_completion`, or `live_ops`. Displays `Insufficient data` transparently for immature cohorts.
3. **Funnel & Worlds:** 8-stage Player Progression Funnel and Worlds 1–4 table identifying highest drop-off world.
4. **Missions, Boss & Secrets:** Dedicated **THE CHRONARCH** phase & defeat diagnostics, puzzle solve rates (`Review Flag` below `40%`), combat totals, collectibles by category, and achievements rarity.
5. **Segments & Engagement:** Progression distribution bar cards plus player behavioral segment table, health classification, inactivity signal, and normalized Engagement Score (`0–100`).
6. **Live Ops & Social:** Event impressions, completions, Chrono Token economy, per-event Seasonal Retention, and privacy-safe social counts.
7. **Errors & Save Health:** `Today`, `7 Days`, and `30 Days` error summary cards plus error triage (`Mark Resolved` / `Reopen`).
8. **Releases & Alerts:** Release version table (`v1.0.0`, `v1.1.0`, `v1.1.1`, `v1.1.2`), threshold health alerts (`>= 20` errors / `>= 5` save failures / `>= 25` auth failures per 24h), and advisory anomaly indicators (`NORMAL|REVIEW|HIGH_RISK`).

## Safe Exports & Caching
- Choose `Today`, `Yesterday`, `7 Days`, `30 Days`, `90 Days`, `All Time`, or `Custom` date range, click **Live Refresh** to bypass the 120s cache (`data_freshness = LIVE`), or export sanitized **CSV** / **JSON** datasets anytime.
