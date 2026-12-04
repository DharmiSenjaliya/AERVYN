# AERVYN: ECHOES OF TIME — Business Continuity Plan

> **Tagline:** CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.  
> **Scope:** Operational continuity across service degradation, personnel absence, infrastructure loss, and third-party dependency failures.

---

## 1. System Criticality Classification

| Tier | Systems Included | Impact if Unavailable |
|---|---|---|
| **Tier 0 — Critical** | Authentication (Sanctum), Primary MySQL/MariaDB DB, Player Saves & Snapshots (`player_progress`, `player_save_snapshots`), Core Gameplay API (`/api/game/*`), Production Backend/Frontend | Core game cannot authenticate or save progress; immediate P0 escalation |
| **Tier 1 — Important** | Studio Admin Panel (`/admin/*`), Achievements, Leaderboards, Live Ops (`live-ops:tick`), Support Portal (`/player/support`), Maintenance Controls | Admin/community features degraded; single-player progression persists safely if Tier 0 holds |
| **Tier 2 — Non-Critical** | Telemetry & Analytics (`/api/analytics/*`), Buyer Demo Telemetry, Social Notifications, Optional Mail Notifications | Fail-safe isolated (`TelemetryService` catches exceptions); core gameplay & saves continue unaffected |

---

## 2. Contingency Playbook for Organizational & Infrastructure Disruptions

- **Developer Unavailable:** All architecture, deployment scripts (`scripts/`), schema migrations (`30` reproducible files), and operational runbooks (`docs/operations/`, `docs/buyer/`) reside cleanly inside source control so any qualified Laravel + React engineer can operate or rebuild the stack from clean source.
- **Hosting / Single Server Unavailable:** Codebase has zero proprietary cloud lock-in. Re-provision any standard Linux (Ubuntu + Nginx + PHP-FPM 8.2+ + MySQL 8.0+) or Windows VPS cleanly via `PRODUCTION_RECOVERY.md` using the latest clean ZIP / Git tag + latest verified DB backup.
- **Database Unavailable:** Core APIs switch to `NOT_READY` (`503` on `/api/health`); frontend `GlobalErrorToast` informs players gracefully without exposing stack traces. Recover DB service before accepting mutations.
- **Email / SMTP Unavailable:** `MAIL_MAILER=log` fallback keeps inquiry/support/registration DB persistence working (`SupportTicket` & `BuyerInquiry` always write synchronously to DB before optional notification dispatch).
- **Analytics / Live Ops Failure:** `TelemetryService` & Live Ops hooks fail softly without crashing `/api/game/save` or `/play` WebGL gameplay.

---

## 3. External & Third-Party Dependency Failure Matrix

| Service / Dependency | Purpose | Criticality | Failure Impact | Fallback / Recovery |
|---|---|---|---|---|
| **MySQL / MariaDB** | Persistent DB storage | Critical | API & saves unavailable | **NO AUTOMATIC FALLBACK** on single-node DB; restore from verified backup or standby replica |
| **Web Hosting / DNS / TLS** | HTTPS & SPA delivery | Critical | Players cannot reach portal | Re-point DNS / re-provision Nginx host from clean bundle (`PRODUCTION_RECOVERY.md`) |
| **SMTP / Mail Provider** | Optional inquiry/ticket mail | Optional | Email alerts delayed | DB tickets & `SocialNotification` still saved (`MAIL_MAILER=log` works safely without external SMTP) |
| **External APM / Sentry** | Optional error aggregation | Optional | External dashboards miss events | Internal `application_errors` table & `laravel.log` continue logging automatically |
| **Three.js / WebGL Browser API** | 3D game rendering | Critical (Client) | 3D scenes won't render on disabled GPU | `ErrorBoundary` displays safe recovery screen without data loss; user switches WebGL-capable browser |

---

## 4. Honest Offline & Degraded Capability Disclosure

| Surface / Capability | Classification | Actual Behavior |
|---|---|---|
| **Core Gameplay Campaign & Cloud Saves (`/play`, `/launcher`)** | **Online Required** | Requires active API + MySQL/MariaDB persistence; client does **not** falsely claim offline multi-world play or offline progression saving. |
| **Static Showcase Copy / Cached SPA Shell** | **Cached Only (Read-Only UI shell if already loaded)** | Static JS chunks loaded by browser remain interactive until navigation/API fetch is required; API writes show clean Retry / Service Notice banner. |
| **Maintenance Mode Outage (`/api/game/*`, `/api/player/*`)** | **Graceful Degradation (503 Notice)** | Gameplay routes block safely with `expected_availability` & `support_contact` while Admin Panel (`/admin/*`), Support Portal (`/player/support`), and `/api/health` stay reachable. |
