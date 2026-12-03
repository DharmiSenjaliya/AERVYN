# AERVYN: ECHOES OF TIME — B2B Sales Demo Guide

## 1. Routes for Live B2B Evaluation
- **Public Product Landing:** `/` — Value positioning, 4 worlds, gameplay mechanics, real screenshots, in-engine trailer, Packages A–D, 10-item Objection FAQ, and Inquiry form.
- **12-Slide Presentation Mode:** `/presentation` — Fullscreen executive sales deck (`INTRO -> PROBLEM/OPPORTUNITY -> PRODUCT -> GAMEPLAY -> TECHNOLOGY -> ADMIN -> COMMERCIAL OPTIONS -> DEMO -> NEXT STEP`), presenter notes (`[N]`), fullscreen (`[F]`), keyboard nav, and privacy-conscious slide telemetry.
- **Interactive Buyer Demo Room:** `/buyer-demo` — Private token validator (`POST /api/buyer-demo/validate-token`), 6 Buyer Profiles, Requirements & Scope Checker, 16-step Guided Tour, Technical Architecture Viewer, White-Label Reskin Simulator, Allowlisted Buyer Document Downloads (`/api/buyer-demo/documents`), and Structured Qualification Inquiry.
- **Isolated Playable 3D Slice:** `/demo` — In-memory sandboxed slice (`World 1: The Lost Kingdom`) with Pause (`[Esc]`), Skip, Restart, Clean View (presentation HUD toggle), Fullscreen, and `/demo/complete`.

## 2. Managing Private Buyer Demo Links (`/admin/buyer-demo`)
- Admins can generate cryptographically hashed evaluation tokens (`aervyn_demo_...`) with buyer name, company, tier, session count limit, and expiry date.
- Expired, exhausted, or revoked links return explicit `403`/`410`/`429` blocks.
- Creation and revocation log non-secret metadata to `AdminActivityLog` (raw tokens are never written to audit logs).
- Demo sessions remain completely isolated from production player saves and admin PII.
