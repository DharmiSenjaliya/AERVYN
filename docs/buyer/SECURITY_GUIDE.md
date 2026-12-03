# AERVYN: ECHOES OF TIME — Security, Storage & Anti-Cheat Guide

## 1. Verified Security Controls
- **Authentication & RBAC:** Sanctum Bearer tokens (`1440` min default expiry), `throttle:auth` (`10/min`), `EnsureAdmin` middleware blocking non-admin users with HTTP `403`, and logout token revocation (`401`).
- **Progression Integrity:** `ProgressionIntegrityService` blocks client-forged `xp`, `level`, `chrono_tokens`, and pre-final `ending_selected`/`campaign_completed` (`422`); `StoryController::assertSafeStoryFlags()` blocks forged ending flags outside `world_final`; optimistic `save_revision` (`409`) prevents stale overwrites; `LiveOpsService` & `ContentExpansionService` use DB transactions + row locking against double spending/collectible duplication.
- **Uploads & XSS/Formula Protection:** `AdminBrandingController` & `AdminMediaController` reject SVG active script payloads (`<?php`, `<script`, `<svg`), inspect image dimensions (`getimagesize()`), rename uploads cleanly, and `.htaccess` inside `backend/public/uploads/` blocks PHP execution. Licensing & lead CSV exports neutralize formula prefixes (`'=CMD`).
- **HTTP Headers & Vulnerability Scans:** `SecurityHeadersMiddleware` sets `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, and API CSP. `composer audit` = `0` advisories; `npm audit --omit=dev` = `0` vulnerabilities.

## 2. Honest Security Boundary
- **Do not claim "100% secure."** Production security depends on HTTPS TLS, disabling `APP_DEBUG=false`, configuring narrow `CORS_ALLOWED_ORIGINS`, rotating secrets, keeping OS/PHP packages updated, and server firewall rules.
