# AERVYN: ECHOES OF TIME — Post-Sale Support Policy

> **Audience:** Commercial Buyers, Resellers, Studios, and Internal Support Operators  
> **Portal:** `/player/support` (`/api/support/tickets`) & `/admin/operations` (`/api/admin/support/tickets`)

---

## 1. Support Scope & Boundaries

Support covers genuine operational assistance for delivered **AERVYN: ECHOES OF TIME** builds:

| Included Within Standard Support | Out of Scope (Separate Commercial Engagement) |
| :--- | :--- |
| Installation & environment configuration verification | Custom new game worlds, bosses, or 3D level creation |
| Database migration & seed troubleshooting | Custom third-party ERP/payment gateway integration |
| Bug reproduction, triage, and documented patch guidance | Unlicensed redistribution or unsupported fork merges |
| Security vulnerability reporting & patch advisories | On-site infrastructure administration of buyer hardware |
| White-label branding / `APP_URL` / CORS / `.env` configuration | Modified core source where upstream patches were overwritten |

> **Honesty Disclosure:** AERVYN is delivered as a commercial source & platform package unless a separate paid Managed SLA Contract is executed. Do **not** assume uncontracted 24/7 phone coverage or guaranteed response timers unless explicitly specified in your signed Master Agreement.

---

## 2. Severity & Priority Classification (`P0` – `P3`)

| Priority | Classification | Typical Symptoms | Target Initial Triage Approach |
| :--- | :--- | :--- | :--- |
| **P0** | Critical / Production Down | Unrecoverable crash across production API, database corruption, active data breach or auth bypass | Immediate internal escalation via Incident Management (`OPEN` -> `INVESTIGATING` -> `MITIGATED`) |
| **P1** | High / Major Degradation | Core campaign save failure, broken buyer demo provisioning, broken admin login, high-frequency `500` errors | Prioritized engineering investigation in next hotfix window |
| **P2** | Medium / Partial Issue | Single UI view visual/layout defect, non-blocking white-label branding glitch, reproducible edge-case API validation bug | Queued for scheduled `PATCH` or `MINOR` release |
| **P3** | Low / General Question | Documentation clarification, configuration how-to, minor enhancement request | Answered in support thread or added to roadmap backlog |

---

## 3. Ticket Lifecycle & Privacy Controls

- **Ticket States:** `OPEN` -> `IN PROGRESS` -> `WAITING FOR BUYER` / `WAITING FOR DEVELOPMENT` -> `RESOLVED` -> `CLOSED`.
- **Ownership & Security:**
  - Buyers/players may only view, reply to, attach safe files (`txt`, `log`, `json`, `png`, `jpg`, `jpeg`, `pdf`, `zip`, `csv` stored privately outside `public/`) to, close, or reopen their **own** tickets (`SupportTicketController` enforces strict owner-or-admin checks with HTTP `403`).
  - Administrative `internal_notes` and `assigned_admin_id` fields are strictly excluded from all buyer-facing serialization (`toBuyerSafeArray()`).
