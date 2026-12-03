# AERVYN: ECHOES OF TIME — Release Management Guide

> **Registry Endpoint:** `/api/admin/operations/releases` (`SoftwareRelease` model)  
> **Baseline Version:** `1.1.2` + `1.2.0-framework`

---

## 1. Semantic Versioning & Release Types

| Release Type | Format Example | Usage |
| :--- | :--- | :--- |
| **MAJOR** | `2.0.0` | Breaking architectural change or major multi-world narrative sequel |
| **MINOR** | `1.2.0` | Additive v1.2 expansion pack (`THE TIMELESS CITY` / new chapters / DLC activation) |
| **PATCH** | `1.1.3` | Non-breaking bug fixes, UI refinements, performance tuning |
| **HOTFIX** | `1.1.2-hotfix.1` | Urgent production `P0`/`P1` stabilization or security remediation |

---

## 2. Standard Release Workflow

1. **Draft & Validate:** Log the release record in **Admin -> Operations & Support -> Releases & Backups** with `status = staged`, documenting `changes`, `bug_fixes`, `security_fixes`, `database_changes`, `migration_requirements`, and explicit `rollback_notes`.
2. **Pre-Release Verification Gate:**
   - Isolated database migration check + full PHPUnit regression pass (`php artisan test`).
   - Production Vite bundle (`npm run build`) with `0` console/runtime errors in Chrome clean-delivery smoke test.
   - `save_compatibility_verified = true` checked across existing `player_saves` and `player_progress`.
3. **White-Label & Clean Packaging Check:**
   - Generate buyer ZIP via `scripts/package-buyer-release.ps1` ensuring `.env`, `.git`, `storage/app/private`, and logs are excluded.
   - Verify SHA-256 checksums (`CHECKSUMS.txt`).
4. **Publication:** Promote `SoftwareRelease` `status` to `released` (`released_by` recorded automatically). If an unexpected issue arises post-rollout, transition to `rolled_back` (`rollback_logged_at` stamped automatically).
