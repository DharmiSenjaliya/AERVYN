# AERVYN: ECHOES OF TIME — Cookie & Browser Storage Policy (DRAFT)

> **IMPORTANT LEGAL NOTICE:** This document is an **operational draft** requiring legal review prior to commercial publication.

**Cookie Policy Version:** `1.0.0-draft`  
**Product:** `AERVYN: ECHOES OF TIME`

---

## 1. How AERVYN Uses Browser Storage & Cookies

AERVYN uses minimal browser storage strictly for authentication, user interface state, audio settings, and optional buyer demo session tracking. **No third-party advertising cookies, social pixels, or cross-site ad trackers are included in the AERVYN codebase.**

### 1.1 Essential Browser Storage (`localStorage` / Session Cookies)

| Key / Identifier | Mechanism | Purpose | Category | Lifespan |
| --- | --- | --- | --- | --- |
| `aervyn_token` | `localStorage` | Stores Sanctum API Bearer token for authenticated API calls | Essential | Cleared on logout / `401` expiry |
| `aervyn_user` | `localStorage` | Stores cached non-sensitive user display summary to prevent UI flicker | Essential | Cleared on logout / `401` |
| `aervyn_audio_muted` (if toggled) | `localStorage` | Remembers Web Audio sound mute preference | Functional / Essential UI | Persistent until cleared |
| `aervyn_demo_session_id` / demo token | `sessionStorage` / `localStorage` | Tracks private/public demo evaluation step state cleanly without touching player tables | Functional (Demo Only) | Session / evaluation duration |
| `XSRF-TOKEN` / `laravel_session` | HTTP Cookie (when stateful domain auth is configured) | CSRF and Laravel session protection on deployments enabling cookie-based stateful Sanctum domains | Essential | Configured via `SESSION_LIFETIME` (default `120` min) |

## 2. Managing Browser Storage & Analytics Preferences
- You may clear `localStorage` or browser cookies at any time via browser settings (which signs out active Sanctum sessions).
- Optional gameplay analytics behavior is controlled server-side in your authenticated **Privacy Center** (`/player/privacy` -> `allow_optional_analytics`), independent of browser cookies.
