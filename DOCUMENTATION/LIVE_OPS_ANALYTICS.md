# AERVYN: ECHOES OF TIME — Live Ops Analytics & Challenge Balance (`v1.1.1`)

## Real Database Telemetry
All KPIs surfaced in `/admin/live-ops` (`GET /api/admin/live-ops/overview` and `GET /api/admin/live-ops/analytics`) are calculated purely from persisted MySQL tables — zero synthetic or simulated counters:
- **Participation & Funnel:** Distinct `EventParticipant` count, active/scheduled event counts, total Event Points, total challenges started vs completed (`PlayerEventProgress`), overall completion percentage, and total rewards claimed.
- **Currency Economy:** Sum of `EARN` vs `SPEND` rows in `live_event_currency_transactions`.
- **Challenge Difficulty Analysis:** Computes per-challenge `(completed / started) * 100%` and classifies each active challenge with `>= 3` attempts into `Too Hard` (`< 30%`), `Balanced` (`30%–90%`), or `Too Easy` (`> 90%`), helping designers tune targets cleanly.

## v1.1.2 Seasonal Retention & Cross-System Integration (`LiveOpsAnalyticsService`)
Inside `/admin/analytics` (**Live Ops & Social** lazy section), AERVYN combines `TelemetryEvent` impressions (`LIVE_EVENT_VIEWED`), `EventParticipant`, `PlayerSeasonProgress`, Chrono Token ledger totals, per-event Seasonal Retention (eligible vs participating vs returning players within UTC event bounds, displaying `'Insufficient data'` when `0` participants exist), and privacy-safe Social counts without double-counting events.
