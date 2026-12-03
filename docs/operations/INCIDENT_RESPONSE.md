# AERVYN: ECHOES OF TIME — Incident Response Manual

> **System Module:** `/admin/operations` -> Incidents Tab (`OperationalIncident` model, `/api/admin/operations/incidents`)

---

## 1. Incident Classification (`P0` – `P3`)

- **P0 (Critical):** Complete service unavailability, authentication compromise, database corruption, or irreversible player save loss.
- **P1 (High):** Major subsystem outage (3D WebGL launch blocked globally, Sanctum token issuance failure, admin panel unreachable).
- **P2 (Medium):** Degraded feature (leaderboard timeout, email delivery failure, social challenge error) with workaround available.
- **P3 (Low):** Minor operational anomaly or non-critical warning.

---

## 2. Standard Incident Workflow (`OPEN` -> `INVESTIGATING` -> `MITIGATED` -> `RESOLVED` -> `CLOSED`)

1. **Detection & Declaration (`OPEN`):**
   - Triggered from `/api/health`, `application_errors` spike, buyer `P0`/`P1` ticket, or server resource alert.
   - Create an `OperationalIncident` entry in `/admin/operations` specifying `title`, `severity`, `affected_system`, and initial `description`.
2. **Investigation (`INVESTIGATING`):**
   - Check Laravel logs (`backend/storage/logs/laravel.log`), PHP/Nginx error logs, database connectivity (`SELECT 1`), and recent entries in `software_releases` / `activity_logs`.
   - Never run destructive commands (`migrate:fresh`, truncating user tables) on live databases.
3. **Containment & Mitigation (`MITIGATED`):**
   - If active user corruption or heavy failure occurs, enable **Maintenance Mode** (`/admin/operations` -> Maintenance tab) with clear `reason`, `expected_availability`, and `support_contact`.
   - Apply rollback procedure or rate-limit mitigation if caused by a recent release.
4. **Resolution (`RESOLVED`):**
   - Verify fix in isolated test suite (`php artisan test`), confirm `/api/health` shows `PASS`, deactivate Maintenance Mode if enabled, and update linked buyer support tickets.
5. **Post-Incident Review (`CLOSED`):**
   - Record permanent `root_cause` and `resolution_summary` directly on the incident record before closing, and document preventive actions in `POST_RELEASE_REVIEW.md`.
