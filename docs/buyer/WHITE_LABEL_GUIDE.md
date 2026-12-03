# AERVYN: ECHOES OF TIME — White-Label Configuration Guide

- **Default Identity:** Preserves official **AERVYN: ECHOES OF TIME**, tagline *CHANGE THE PAST. SURVIVE THE PRESENT. DISCOVER THE FUTURE.*, and official logo `/assets/aervyn-logo.png` (`frontend/public/assets/aervyn-logo.png`).
- **Authorized Customizations (`/admin/branding`):** Product name, tagline, PNG logo/favicon upload (validated & XSS-scanned, PHP execution disabled in `public/uploads/`), company info, primary/secondary/accent theme colors, footer text, and feature flags (`BrandingController::DEFAULT_BRANDING`).
- **Instant Restore:** `POST /api/admin/branding/reset` cleanly restores official AERVYN defaults.
- **Security Boundaries:** White-label settings cannot alter authentication rules, Sanctum expiration, RBAC roles, database credentials, or server security middleware.
