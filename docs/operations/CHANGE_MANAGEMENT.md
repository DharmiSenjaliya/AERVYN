# AERVYN: ECHOES OF TIME — Change Management Policy

> **Goal:** Ensure post-delivery modifications preserve campaign stability, save compatibility, licensing integrity, and buyer white-label configurations.

---

## 1. Change Categories

| Type | Examples | Required Validation |
| :--- | :--- | :--- |
| **Standard Change** | Copy updates in Marketing CMS, white-label theme colors/tagline, live event scheduling | Admin audit trail (`AdminActivityLog`), quick browser check |
| **Normal Release (`MINOR` / `PATCH`)** | Bug fixes, UI improvements, API hardening, incremental additive migrations | Full PHPUnit regression suite, `vite build`, Chrome smoke verification |
| **Emergency Change (`HOTFIX`)** | `P0`/`P1` production fix or critical CVE patch | Targeted regression test + PHPUnit run, documented rollback notes |
| **Major Expansion (`MAJOR`)** | Schema-significant updates or v1.2+ world content packs | Additive migrations only, save-state backward compatibility proof, clean install test |

---

## 2. Mandatory Pre-Deployment Checklist

1. **Database Safety:** Verify every new migration is **additive** (new tables or nullable columns). Never rely on `migrate:fresh` or `migrate:reset` in live environments.
2. **Save Compatibility:** Confirm existing `player_saves` and `player_profiles` JSON/rows load cleanly without requiring save wipes (`save_compatibility_verified=true` on `SoftwareRelease`).
3. **Configuration Preservation:** Confirm buyer `.env`, `storage/app/private`, and `public/assets/branding` uploads are never overwritten during deployment.
4. **Rollback Plan:** Every `software_releases` record must document `rollback_notes` before transition to `released`.
5. **Verification Gate:** Run backend test suite + `npm run build` + health endpoint verification (`/api/health`) after every change.
