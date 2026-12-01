# AERVYN: ECHOES OF TIME — Post-Release Support & Issue Triage (`v1.1.0`)

**Product:** AERVYN: ECHOES OF TIME  
**Current Version:** `1.1.0`  
**Previous Version:** `1.0.0`  

---

## 1. Issue Classification Matrix

| Severity | Definition | Examples | Target Response |
|---|---|---|---|
| **Critical (Sev-1)** | Complete service outage, data/save corruption, auth bypass, active security vulnerability, or full campaign blocker | Unhandled 500 on `/api/game/save`, MySQL lock/down, Admin guard bypass, progression wipe | Immediate containment + maintenance mode + emergency hotfix |
| **High (Sev-2)** | Major gameplay system failure, API errors, broken Admin triage, serious mobile layout/touch blocker | Boss phase lock, world transition failure, mobile HUD lock, broken checkout/inquiry submission | Priority sprint patch (`1.1.x`) |
| **Medium (Sev-3)** | Isolated UX bug, minor gameplay/analytics discrepancy, non-blocking performance hitch | Telemetry filter quirk, camera snap edge case, minor audio fade artifact | Scheduled maintenance batch |
| **Low (Sev-4)** | Cosmetic UI alignment, wording typo, minor animation timing | Label contrast tweak, icon spacing, tooltip grammar | Backlog polish |

---

## 2. Channels & Intake
- **Player In-App Tickets:** Authenticated players submit categorized tickets (`bug`, `gameplay`, `feature`, `performance`, `audio`, `visual`, `account`, `other`) via `/player/profile` -> `POST /api/player/feedback`.
- **Public Inquiries & Bug Reports:** Submitted cleanly via `/api/feedback` (`throttle:auth` protected).
- **Admin Triage:** Reviewed via `/admin/feedback` (`AdminFeedbackController`) with status transitions (`new` -> `under_review` -> `in_progress` -> `resolved` / `closed` / `duplicate` / `rejected`), severity priority, internal notes, and `known_bug_ref` tracking.
