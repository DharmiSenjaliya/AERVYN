# AERVYN: ECHOES OF TIME — Incident Response Playbook (`v1.1.2`)

**Operational Workflow:** `Detect -> Classify -> Contain -> Investigate -> Fix -> Verify -> Document -> Release`  
**Severity Tiers:** `P0 Critical` (data breach / RCE / total outage — immediate containment), `P1 High` (privilege/anti-cheat bypass — same-day patch), `P2 Medium` (rate/UI/error bug — scheduled release), `P3 Low` (hardening/informational).

---

## 1. Detect
- **Automated Readiness Probe:** `GET /api/health` checks MySQL connectivity, cache write/read, storage permissions, and active `maintenance_mode` without exposing credentials or stack traces.
- **Security & Analytics Monitoring:** `/admin/activity-logs` (`GET /api/admin/security/overview`) and `/admin/analytics` surface failed logins (`24h`/`7d`), `401`/`403`/`429` blocks, `SAVE_FAILED`, `SAVE_CONFLICT`, `CLIENT_ERROR`, and advisory anomaly indicators alongside `storage/logs/security-*.log`.

## 2. Contain
- Enable safe server maintenance mode via Admin Settings (`POST /api/admin/settings/maintenance` with `enabled: true` and human-readable reason).
- `CheckMaintenanceMode` immediately halts non-admin `/api/game/*`, `/api/player/*`, and `/api/social/*` writes (`503`) to prevent save corruption while keeping `/api/admin/*`, `/api/health`, `/api/config/*`, and `/api/auth/login` accessible.

## 3. Investigate
- Inspect sanitized logs in `backend/storage/logs/` and database telemetry (`telemetry_events` & `admin_activity_logs`) — never query or dump user password hashes or raw tokens.
- Reproduce safely against staging/local test copy or PHPUnit `DatabaseTransactions` feature test.

## 4. Fix & Verify
- Implement minimal root-cause fix + regression test (`php artisan test`, `npm run build`, live browser verification).
- Never run `php artisan migrate:fresh` against production data.

## 5. Document
- Disable maintenance mode (`enabled: false`), verify `GET /api/health` returns `status: ok`, link resolved feedback tickets to the `known_bug_ref` identifier, and record outcome in `CHANGELOG.md`.
