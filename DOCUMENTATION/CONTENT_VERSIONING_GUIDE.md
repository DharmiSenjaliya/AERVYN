# AERVYN: ECHOES OF TIME — Content Versioning & Safe Rollback Guide (`v1.2`)

**Applies To:** `ContentModuleVersion`, `ContentExpansionService::createVersionSnapshot`, `rollbackToVersion`

---

## 1. Snapshot Architecture

Every module creation and status transition automatically appends a `content_module_versions` record containing:
- `version` (e.g., `1.2.0-framework`, `1.2.1`)
- `change_summary`, `status_at_snapshot`, `published_at`
- `snapshot_payload` (module config, feature flags, announcements, child entity counts)
- `is_current` boolean pointer + `created_by` actor audit

Historical versions are **preserved**, never deleted on rollback.

## 2. Safe Rollback Procedure

1. Open **Admin -> v1.2 Expansions -> Modules & Versioning -> Versions** (or `GET /api/admin/expansions/modules/{id}/versions`).
2. To immediately hide problematic content without altering schemas, either toggle `feature_expansion_enabled` to `false` or set status to `unpublished`.
3. To revert module metadata to a known clean release snapshot, click **Rollback** (`POST /api/admin/expansions/modules/{id}/rollback/{versionId}`), which runs inside `DB::transaction()` and logs `rollback_expansion_module` to `admin_activity_logs`.
4. Database rollback for schema updates uses incremental migrations (`down()` only on emergency staging tests — never `migrate:fresh` in production).
