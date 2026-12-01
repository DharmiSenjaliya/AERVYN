# AERVYN: ECHOES OF TIME — Live Ops Event & Retention Analytics (`v1.1.0`)

**Endpoint:** `GET /api/admin/live-ops/overview` (`AdminLiveOpsController`)

---

## Real Database Metrics Tracked (Zero Fabricated Numbers)
- **Active Events Count:** Active events within authoritative UTC windows.
- **Total Participants:** Distinct `user_id` count across `event_participants`.
- **Challenges Started / Completed:** Aggregate count across `player_event_progress` (incl. historical daily/weekly periods).
- **Completion Rate (%):** `challenges_completed / challenges_started * 100` (`0` when empty).
- **Average Progress (%):** Live mean percentage toward challenge targets across active & historical participants.
- **Rewards Claimed:** Sum of claimed challenge rewards + redeemed Chrono Token Vault items.
- **Total Event Points:** Exact sum of `event_points` across all `event_participants`.
- **Privacy Compliance:** Zero email addresses, passwords, or private account flags are surfaced on public or cross-player event leaderboards.
