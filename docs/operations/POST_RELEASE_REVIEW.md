# AERVYN: ECHOES OF TIME — Post-Release Review Template & Governance

> **Usage:** Mandatory after any `MINOR`/`MAJOR` release, `HOTFIX`, or `P0`/`P1` production incident (`POST_RELEASE_REVIEW`).

---

## 1. Review Record Template

| Field | Details to Record |
| :--- | :--- |
| **Release / Incident ID** | e.g., `v1.1.2` or `INC-004` |
| **Date & Operator** | UTC timestamp + Admin lead |
| **Summary of Change / Outage** | Concise factual description (no speculation) |
| **What Worked Well** | Fast detection, clean migration, zero save loss, etc. |
| **Gaps Encountered** | Missing runbook clarity, missing validation, delayed reproduction |
| **Verified Root Cause** | Confirmed technical cause verified against code/logs |
| **Preventive Action Items** | Linked code fix, PHPUnit test added, health check enhancement, documentation update |

---

## 2. Release Retrospective Principles

- Never classify an operational check as verified without observed log/test evidence.
- Document every known limitation transparently (`docs/KNOWN_ISSUES.md`, `docs/operations/`).
- Preserve all existing buyer saves, admin settings, and white-label branding overrides across every update.
