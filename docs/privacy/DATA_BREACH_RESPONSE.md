# AERVYN: ECHOES OF TIME — Data Breach & Privacy Incident Response Plan

**Product:** `AERVYN: ECHOES OF TIME`  
**Important Note:** Applicable statutory or regulatory breach notification timelines (such as GDPR, state data breach laws, or contractual SLA terms) **depend on jurisdiction and incident facts and MUST be assessed immediately with qualified legal counsel.** Do not rely on fixed assumptions without legal guidance.

---

## 1. Detection
- **Technical Signals:** `AdminSecurityController` (`/api/admin/security/overview`) flags repeated failed logins, `429` spikes, or anomalous activity; `AdminOperationsPage` surfaces `500` error spikes or unresolved `application_errors`; `PrivacyAuditLog` & `AdminActivityLog` track anomalous export downloads, mass role changes, or unexpected deletion runs.
- **Human Signals:** Buyer support tickets (`P0`/`P1`), vulnerability reports, hosting provider alerts, or unexpected DB dump files detected outside backup schedules.

## 2. Classification
| Severity | Criteria Example | Escalation |
| --- | --- | --- |
| **SEV-1 (Critical Data Breach)** | Confirmed unauthorized access to `users`, `buyer_inquiries`, `commercial_licenses`, private `storage/app/private/`, DB dumps, or admin credentials | Immediate Super Admin + Infrastructure Ops + Legal Counsel escalation |
| **SEV-2 (Contained Exposure / Suspected Compromise)** | Compromised single player/staff token, misconfigured permissions blocked before bulk exfiltration, or unredacted log entry discovered | Super Admin + Security Owner containment within 1 hour |
| **SEV-3 (Near-Miss / Anomaly)** | Brute-force probe blocked by `throttle:auth`, isolated `403` IDOR attempt, or false-positive alert | Log incident in `/admin/operations`, monitor 24h |

## 3. Containment
1. **Isolate Compromised Accounts & Tokens:** Deactivate impacted user/admin accounts (`POST /api/admin/users/{id}/toggle-status` or `players/{id}/status`) and revoke Sanctum `personal_access_tokens` (`DELETE` affected rows in DB / `tokens()->delete()`).
2. **Rotate Exposed Secrets:** Rotate `APP_KEY`, database credentials, SMTP/API keys, and revoke compromised `buyer_demo_access` links (`POST /api/admin/buyer-demo/links/{id}/revoke`).
3. **Restrict Traffic if Active Exploit:** Enable Safe Maintenance Mode (`maintenance_mode = true`) via Admin Console or DB `game_settings`, and block malicious source IPs at reverse proxy/WAF.
4. **Preserve Evidence:** Do **not** overwrite `storage/logs/security-*.log`, `privacy_audit_logs`, or `admin_activity_logs`; snapshot database state before cleanup.

## 4. Investigation
- Correlate `storage/logs/security-*.log` timestamps, `admin_activity_logs`, `privacy_audit_logs`, Nginx/Apache access logs, and `personal_access_tokens.last_used_at`.
- Identify root cause (credential reuse, IDOR, misconfigured web server permissions, leaked `.env`, or external host breach) and verify backup integrity (`database/backups/.htaccess` and SHA-256 verification).

## 5. Impact Assessment
Determine strictly from evidence:
- Which tables/storage directories were accessed (`users`, `buyer_inquiries`, `support_tickets`, `privacy_exports/`, `backups/`).
- Number and identity of affected players, buyers, or commercial partners.
- Whether plaintext PII vs. bcrypt hashes vs. redacted records were involved.

## 6. Recovery
- Patch the root cause (code fix, Nginx/Apache config hardening, secret rotation).
- Purge compromised export files/tokens (`php artisan privacy:cleanup`).
- Restore clean pre-incident backup only if unauthorized data tampering occurred (`docs/operations/BACKUP_RESTORE_RUNBOOK.md`).
- Re-verify readiness via `GET /api/health` and `POST /api/admin/operations/integrity-audit`.

## 7. Required Notifications
- **Assess Legal Obligations:** Engage qualified legal counsel immediately to determine whether notification to data protection authorities, commercial buyers, or affected players is legally or contractually required under applicable law, including exact statutory deadlines and required content.
- **Operational Transparency:** Communicate accurate verified facts only; never include exported personal data or credentials inside notification messages.

## 8. Post-Incident Review
- Record the incident timeline, root cause, affected scope, and preventive action items in `/admin/operations` and `CHANGELOG.md` / post-mortem archive.
- Update automated PHPUnit regression tests to prevent recurrence.
