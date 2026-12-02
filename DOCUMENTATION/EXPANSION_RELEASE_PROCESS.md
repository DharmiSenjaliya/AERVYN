# AERVYN: ECHOES OF TIME — Expansion Content Release Process (`v1.2`)

**Applies To:** Studio Producers, QA Leads, Admin Operators

---

## 1. Nine-Stage Governance Pipeline

```text
Development (draft / in_development)
   │
   ▼
Internal Testing (Sandbox API & isolated preview state)
   │
   ▼
QA (Automated PHPUnit + manual verification in status: qa)
   │
   ▼
Preview (GET /api/admin/expansions/modules/{id}/preview — zero live impact)
   │
   ▼
Staging (Verify migrations + clean Vite build + feature flags false->true check)
   │
   ▼
Release Candidate (Create immutable version tag via POST /versions)
   │
   ▼
Production (Set UTC publish_at window -> transition status: published -> enable feature flag)
   │
   ▼
Monitoring (Real-data Admin Expansion Analytics & ApplicationError logs)
   │
   ▼
Rollback if required (Disable feature flag / set unpublished / POST /rollback/{versionId})
```

---

## 2. Hard Rules
- Never publish untested content directly (`draft -> published` without QA & Preview checks).
- Never announce unreleased DLC dates or publish banners for `in_development` modules (`announcement_enabled = false` until QA pass).
- Verify white-label compatibility (`BrandingContext`) and mobile viewport layout (`360px`–`1920px`) before enabling `feature_expansion_enabled`.
