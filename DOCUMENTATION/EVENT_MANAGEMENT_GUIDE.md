# AERVYN: ECHOES OF TIME — Event Management Guide (`v1.1.0`)

**Admin Module:** `/admin/live-ops` (`AdminLiveOpsController`)  
**Audit Trail:** Every lifecycle mutation logs to `admin_activity_logs` (`EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_SCHEDULED`, `EVENT_ACTIVATED`, `EVENT_PAUSED`, `EVENT_COMPLETED`, `EVENT_ARCHIVED`, `CHALLENGE_CREATED`, `REWARD_UPDATED`).

---

## 1. Publishing Lifecycle Workflow
```text
DRAFT -> SCHEDULED -> ACTIVE -> PAUSED / COMPLETED -> ARCHIVED
```
1. Create a **Draft** event with original AERVYN title, lore description, UTC start/end timestamps (`ends_at > starts_at`), and optional non-destructive modifiers.
2. Attach active challenges under the **Challenges** tab (`KILL`, `COLLECT`, `COMPLETE_MISSION`, `COMPLETE_SIDE_MISSION`, `COMPLETE_PUZZLE`, `DISCOVER_LOCATION`, `USE_ABILITY`, `DEFEAT_BOSS`, `COMPLETE_TIME_TRIAL`, `SURVIVE`).
3. Use **Preview** on the Event card to inspect exact player presentation safely without mutating any player data.
4. Click **Activate** — backend validation enforces valid UTC windows and `>= 1` active challenge before permitting publication.

## 2. Original Live Ops Event: THE CHRONO ECLIPSE
Seeded via `LiveOpsSeeder` as AERVYN's flagship original seasonal event: temporary temporal echoes surface across Lost Kingdom, Broken Present, and Fractured Future without altering canon story flags or endings.
