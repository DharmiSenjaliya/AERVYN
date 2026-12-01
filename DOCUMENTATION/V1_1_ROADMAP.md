# AERVYN: ECHOES OF TIME — v1.1 Release Roadmap & Change Ledger

**Promoted Version:** `1.1.0` (from `1.0.0`)  
**Release Date:** December 1, 2026

---

## Delivered in `v1.1.0`
1. **Minimum-Data Event Analytics (`telemetry_events`, `TelemetryService`, `AnalyticsController`):** Safe tracking across account, campaign, save resilience, client error, and commercial buyer funnels surfaced in `/admin/analytics`.
2. **Cloud Save Revision Conflict Detection (`save_revision` + `409 Conflict`):** Optimistic concurrency protection across concurrent browser sessions + automatic background `visibilitychange` flush in `SaveSystem.js`.
3. **Maintenance Mode Enforcement (`CheckMaintenanceMode`):** Graceful HTTP `503` guard on player/game/social endpoints during maintenance while preserving full `/admin/*`, `/health`, and `/config/*` availability.
4. **Expanded Player Feedback & Admin Triage (`/player/profile`, `/admin/feedback`):** In-portal player ticket submission (`GET`/`POST /api/player/feedback`), `under_review`/`closed`/`duplicate` workflow, priority assignment, sanitized `device_info`, and `known_bug_ref` linking.
5. **Enterprise Buyer Lead Audit Trail (`/admin/inquiries`):** Tracks `assigned_admin_id`, `last_contacted_at`, and `status_history` JSON timeline on every CRM update.
6. **Player Profile Progression Summary (`/player/profile`):** Live completion breakdown across Overall %, Worlds 1–4, Side Missions, Collectibles, Achievements, Ending A, and Ending B.
7. **Three.js Long-Session Stability (`GameEngine.jsx`):** Added `webglcontextlost` safe pause notification + tab `visibilitychange` audio/loop stabilization.
