# AERVYN: ECHOES OF TIME — Admin Security & Governance (`v1.1.2`)

## Role Architecture & Controls
- **Role Scope:** AERVYN operates intentionally with a dedicated `admin` role for studio operators (covering Players, Gameplay, Content, Live Ops, Analytics, Feedback/Support, Buyer Leads, White-Label Branding, Settings, and Security Monitoring) cleanly separated from `player`.
- **Enforcement:** All `/api/admin/*` endpoints execute behind `auth:sanctum` + `AdminMiddleware`, enforcing authenticated status (`401`), `isAdmin()` (`403`), `!is_banned` (`403`), and `is_active` (`403`).
- **Audit Trail:** Administrative actions (login, player suspension, maintenance mode toggle, branding reset, Live Ops mutations, scheduler ticks) write immutable records to `admin_activity_logs` and `live_event_audit_logs` with zero player delete access.
- **White-Label Boundary:** `AdminBrandingController::update` accepts only approved visual/brand keys and cannot alter authentication rules, database settings, `APP_KEY`, admin permissions, or security headers.
- **Buyer Demo Isolation:** Buyer demo links store hashed SHA-256 tokens (`buyer_demo_access_links`), enforce usage/expiry caps, revoke immediately on admin toggle, and remain strictly isolated from player saves and admin analytics.
