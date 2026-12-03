# AERVYN: ECHOES OF TIME — Long-Term Maintenance Roadmap

> **Scope:** Planned operational & engineering maintenance cycles beyond the `v1.1.2` + `1.2.0-framework` delivery baseline.

---

## 1. Cadence by Horizon

| Horizon | Focus Area | Concrete Operational Tasks |
| :--- | :--- | :--- |
| **Weekly (Live Deployments)** | Operational Health & Support Hygiene | Review `/admin/operations` health probes, resolve `application_errors` (`NEW` -> `CLOSED`), triage buyer tickets, confirm cron-scheduled backups |
| **Monthly** | Dependency & Security Audits | Run `composer audit` & `npm audit --omit=dev`, apply non-breaking security patches (`PATCH`), execute non-destructive DB restore drill |
| **Quarterly** | Performance & Browser Compatibility | Re-verify Chrome/Edge/Firefox Three.js rendering telemetry, prune archived sessions/telemetry per retention policy, review Buyer Environments versions |
| **Expansion Milestones (`v1.2+`)** | Modular Content Activation | Activate prepared v1.2 blueprints (`THE TIMELESS CITY`, *THE PARADOX WARDEN*) when full 3D assets, audio, and localization are completed and QA-signed |

---

## 2. Deferred / Buyer-Dependent Operational Enhancements

The following capabilities depend on buyer hosting infrastructure and are **intentionally not hardcoded** into the source package:
- External error/APM aggregator forwarding (e.g., Sentry DSN / OpenTelemetry collector).
- Automated cloud object storage backup shipping (S3 / GCS / Azure Blob cron).
- Dedicated queue worker supervisor (`systemd` / Horizon) if switching from `QUEUE_CONNECTION=sync` to `database`/`redis`.
