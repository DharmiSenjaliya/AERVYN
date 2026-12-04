# AERVYN: ECHOES OF TIME — Incident & Security Recovery Manual

> **System Module:** `/admin/operations` -> Incidents Tab (`OperationalIncident`, `/api/admin/operations/incidents`)

---

## 1. Severity Classification (`P0` – `P3`)

- **P0 Critical:** Complete service outage, database corruption, active authentication/token compromise, or verified irreversible player data risk.
- **P1 High:** Core subsystem outage (3D WebGL launch failure, cloud save outage, Sanctum login failure, broken admin portal).
- **P2 Medium:** Partial subsystem degradation with safe workaround (leaderboard slowdown, mail fallback to log, UI glitch).
- **P3 Low:** Minor non-blocking operational issue or documentation request.

---

## 2. Standard 8-Stage Incident Response Lifecycle

```text
Detect -> Classify -> Contain -> Investigate -> Recover -> Verify -> Communicate -> Post-Incident Review
```

1. **Detect:** Triggered via `/api/health` (`NOT_READY`/`DEGRADED`), `/admin/operations` alerts, `AdminSecurityController` anomalies, or buyer support `P0`/`P1` ticket.
2. **Classify:** Assign `P0`–`P3` severity and create an `OperationalIncident` entry (`status = OPEN`).
3. **Contain:** Enable Maintenance Mode (`expected_availability` + `support_contact` kept honest; `/admin/*` unlocked) or rate-limit/isolate impacted endpoints (`status = INVESTIGATING -> MITIGATED`).
4. **Investigate:** Inspect `storage/logs/laravel*.log`, `application_errors`, `admin_activity_logs`, `failed_jobs`, and `software_releases`. **Never overwrite/truncate logs before investigation.**
5. **Recover:** Execute controlled patch, rollback (`RELEASE_ROLLBACK.md`), or verified DB/save snapshot recovery (`BACKUP_RESTORE_RUNBOOK.md`).
6. **Verify:** Run isolated tests / read-only `POST /api/admin/operations/integrity-audit` / `/api/health` (`READY`).
7. **Communicate:** Update buyer support thread (`SupportTicket`) cleanly with verified status & resolution (no secret leakage).
8. **Post-Incident Review:** Transition incident to `RESOLVED` -> `CLOSED` with `root_cause`, `resolution`, and action items in `POST_RELEASE_REVIEW.md`.

---

## 3. Security Incident Recovery Playbook (9 Mandatory Steps)

1. **Preserve Evidence:** Archive `laravel.log`, web access logs, `admin_activity_logs`, and `live_event_audit_logs` read-only **before** clearing/rebuilding.
2. **Identify Affected Systems:** Audit `personal_access_tokens`, `users` roles (`role = 'admin'`), `backup_verification_logs`, and file integrity across `backend/public/` & `storage/`.
3. **Restrict Access:** Enable Maintenance Mode or temporarily block attacker IPs/accounts (`is_banned = true` / `is_active = false`).
4. **Rotate Compromised Secrets:** Rotate `APP_KEY`, DB passwords, Mail/Storage credentials, and admin passwords (`PRODUCTION_RECOVERY.md`).
5. **Invalidate Affected Sessions & Tokens:** Revoke impacted or all `personal_access_tokens` rows cleanly.
6. **Restore Known-Good Application / Data:** Deploy clean verified build (`composer.lock` / `package-lock.json` verified) and clean backup prior to compromise if data tampered.
7. **Verify Integrity:** Run `POST /api/admin/operations/integrity-audit`, verify `PlayerSaveSnapshot` SHA-256 checksums, verify `git status` clean.
8. **Monitor:** Watch `/api/admin/security/overview` (`failed_logins_24h`, `rate_limit_hits_24h`, `anti_cheat_rejections_24h`).
9. **Document Incident:** Record permanent security root cause & patch release in `software_releases` (`security_fixes`).
