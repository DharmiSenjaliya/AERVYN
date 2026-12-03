# AERVYN: ECHOES OF TIME — Security Patch & Vulnerability Process

> **Reference Controls:** `SecurityHeadersMiddleware`, `ProgressionIntegrityService`, `SupportTicketController` private vault (`storage/app/private/support_attachments/`)

---

## 1. Vulnerability Intake & Assessment

1. Reports may arrive via `P0`/`P1` buyer support ticket (`Category: Security`), internal audit, or automated `composer audit` / `npm audit --omit=dev`.
2. Verify exploitability, affected versions (`backend_version` / `frontend_version`), and impacted components (`API`, `Auth`, `Upload`, `Database`, `Three.js`).
3. Classify severity (`Critical` -> `P0`, `High` -> `P1`, `Medium` -> `P2`, `Low` -> `P3`) and open a tracked `OperationalIncident` (`affected_system: Security`) if active environments are exposed.

---

## 2. Patching & Buyer Advisory Procedure

1. Follow `HOTFIX_PROCESS.md` to implement minimal-scope remediation with zero regression to existing saves or admin controls.
2. Require explicit negative-path regression tests in `backend/tests/Feature/` (IDOR blocking, upload allowlist rejection, CSRF/Sanctum auth checks).
3. Update `CHANGELOG.md` and `software_releases` (`security_fixes` field populated honestly).
4. Notify affected buyers listed in **Buyer Environments (`/admin/operations` -> White-Label & Envs tab)** whose deployed `backend_version` / `frontend_version` falls below the patched version.
