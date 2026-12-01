# AERVYN: ECHOES OF TIME — Live Ops Admin Operations Guide (`v1.1.1`)

## 10-Tab Administrative Suite (`/admin/live-ops`)
Accessible strictly to active Admin accounts (`AdminMiddleware`):
1. **Overview:** Active/scheduled event KPIs, challenge completion rate, total Chrono Tokens earned/spent, and quick event lifecycle controls.
2. **Events:** Create Draft events across all 8 event types (`seasonal`, `daily`, `weekly`, `special`, `community`, `story_event`, `challenge_event`, `time_limited`), set visibility (`public`, `admin_preview`, `invite_only`), replay policies, `min_player_level` / `required_world_id` eligibility rules, **Preview** player view safely, and **Duplicate** config-only drafts (`POST /api/admin/live-ops/events/{id}/duplicate` — copies config + challenges ONLY, zero player progress or currency).
3. **Templates:** Inspect and toggle the 8 standardized blueprint templates (`EXPLORATION`, `COMBAT`, `PUZZLE`, `TIME_TRIAL`, `COLLECTION`, `SURVIVAL`, `ABILITY`, `STORY`).
4. **Challenges:** Author and duplicate challenge directives with difficulty, objective types, and XP/token rewards.
5. **Seasonal Track:** Monitor Season definitions and level milestones (read-only once archived/immutable).
6. **Event Shop:** Publish/unpublish deterministic cosmetics, titles, badges, frames, and collectibles.
7. **Participants:** View real `EventParticipant` scores and cleared counts.
8. **Leaderboards:** Inspect 3-tier deterministic leaderboard standings per event.
9. **Analytics & Difficulty:** Identify imbalanced challenges automatically (`Too Hard < 30%`, `Balanced 30%–90%`, `Too Easy > 90%`).
10. **Notifications & Audit Logs:** Broadcast bulletins and inspect immutable `LiveEventAuditLog` records, plus trigger `Run Lifecycle Tick` anytime.
